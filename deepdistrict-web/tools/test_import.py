"""End-to-end test of "Import from AI" packs, SAT Math / TOEFL Reading scoring and question-set share links.

    python3 tools/test_import.py

Starts its own server on a free local port with DD_DATA_DIR pointing at a new temporary folder (a fresh, empty
database — never the centre's data), signs up a test admin through /api/setup, adds one test learner, imports every
pack in tools/sample_packs/ and checks: dry run, duplicate import, that no existing table row is changed by an import,
SAT typed-answer equivalents (1/2 = .5 = 0.5), Complete-the-Words scoring, adaptive module 2, share link on/off,
time window and attempt limit, learner access through the link, staff-only routes and the notes PDF payload.
Also: the SVG sanitiser, table / chart checks, picture uploads (wrong file type, too large), zip packs (and a zip-slip
attempt), exact / near duplicates, saved blueprints, present mode without answers, student / teacher PDF payloads.
Standard library only. Exit code 0 = all passed.
"""

import base64
import glob
import io
import struct
import zipfile
import zlib
import http.cookiejar
import json
import os
import socket
import sqlite3
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "server"))
TMP = tempfile.mkdtemp(prefix="dd-import-test-")
os.environ["DD_DATA_DIR"] = TMP                     # media.py / exams.py read this at import: never the centre's data folder
import exams  # noqa: E402
import media  # noqa: E402
import packs  # noqa: E402

FAILS = []


def ok(cond, what):
    print(("  ok   " if cond else "  FAIL ") + what)
    if not cond:
        FAILS.append(what)


class Client:
    def __init__(self, base):
        self.base = base
        self.op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

    def call(self, method, path, body=None):
        data = json.dumps(body or {}).encode() if method == "POST" else None
        req = urllib.request.Request(self.base + "/api/" + path, data=data, method=method,
                                     headers={"Content-Type": "application/json", "X-DD": "1"} if method == "POST" else {})
        try:
            with self.op.open(req, timeout=30) as r:
                return r.status, json.loads(r.read() or b"{}")
        except urllib.error.HTTPError as e:
            return e.code, json.loads(e.read() or b"{}")

    def get(self, path):
        return self.call("GET", path)

    def post(self, path, body=None):
        return self.call("POST", path, body)


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


def snapshot(db):
    con = sqlite3.connect(f"file:{db}?mode=ro", uri=True)
    out = {}
    for (t,) in con.execute("SELECT name FROM sqlite_master WHERE type='table'"):
        if t in ("auth_sessions", "sqlite_sequence"):
            continue
        key = (lambda r: r) if t in ("audit", "doc_export_log", "archive") else (lambda r: r[:2]) if t in ("records", "exam_item_versions") else (lambda r: r[:1])
        out[t] = {json.dumps(key(r), ensure_ascii=False): r for r in con.execute(f"SELECT * FROM {t}")}
    con.close()
    return out


def compare(before, after, allowed_new):
    changed, new = [], {}
    for t, rows in before.items():
        for k, r in rows.items():
            if after.get(t, {}).get(k) != r:
                changed.append((t, k))
    for t, rows in after.items():
        n = len(set(rows) - set(before.get(t, {})))
        if n:
            new[t] = n
    return changed, {t: n for t, n in new.items() if t not in allowed_new}


def answer_section(cli, aid, view, answers):
    return cli.post("exam/answer", {"id": aid, "section": view["current"], "answers": answers})


def choice_index(item, text):
    return str(item["choices"].index(text))


def main():
    tmp = TMP
    port = free_port()
    env = dict(os.environ, DD_DATA_DIR=tmp, DD_SEED="0", DD_NO_IMPORT="1", DD_SEED_PHOTOS="0", PYTHONUNBUFFERED="1")
    log = open(os.path.join(tmp, "server.log"), "w")
    srv = subprocess.Popen([sys.executable, os.path.join(ROOT, "server", "app.py"), str(port)], env=env, stdout=log, stderr=subprocess.STDOUT, cwd=ROOT)
    base = f"http://127.0.0.1:{port}"
    try:
        for _ in range(100):
            try:
                urllib.request.urlopen(base + "/api/status", timeout=1)
                break
            except OSError:
                time.sleep(0.2)
        db = os.path.join(tmp, "deepdistrict.db")
        if not os.path.exists(db):
            db = (glob.glob(os.path.join(tmp, "*.db")) or [db])[0]
        print("Server", base, "data", tmp)
        admin, learner, learner2 = Client(base), Client(base), Client(base)

        print("1. accounts")
        st, r = admin.post("setup", {"name": "Test Admin", "email": "admin@example.test", "password": "test-password-1"})
        ok(st == 200, "admin created through /api/setup")
        users = [{"id": "utest01learner", "role": "student", "name": "Learner One", "email": "learner1@example.test", "active": True},
                 {"id": "utest02learner", "role": "student", "name": "Learner Two", "email": "learner2@example.test", "active": True}]
        st, r = admin.post("sync", {"upserts": {"users": [dict(users[0], password="staff-set-1")]}})
        ok(st == 403, "staff cannot set a learner's password")
        st, r = admin.post("sync", {"upserts": {"users": users}})
        ok(st == 200, "two test learners added " + (r.get("error") or ""))
        for u, pw in ((users[0], "learner-pass-1"), (users[1], "learner-pass-2")):
            st, r = admin.post("invite", {"id": u["id"]})
            link = r.get("link") or ""
            ok(st == 200 and "t=" in link and "new=1" in link, "sign-up link made for " + u["id"])
            tok = link.split("t=", 1)[1].split("&", 1)[0]
            ok(Client(base).post("reset", {"token": tok, "password": pw})[0] == 200, "learner sets their own password")
            ok(Client(base).post("reset", {"token": tok, "password": pw})[0] != 200, "the link works only once")
        ok(learner.post("login", {"email": "learner1@example.test", "password": "learner-pass-1"})[0] == 200, "learner 1 signs in")
        ok(learner2.post("login", {"email": "learner2@example.test", "password": "learner-pass-2"})[0] == 200, "learner 2 signs in")
        ok(learner.post("exam/import", {"pack": {}, "dryRun": True})[0] == 403, "learners cannot use exam/import (staff only)")

        print("1b. self sign-up (admin approves; the password is set only through the email owner's link)")
        form = {"role": "student", "name": "New Applicant", "email": "applicant@example.test", "phone": "0800000000", "agree": True}
        ok(Client(base).get("status")[1].get("signup") is False, "self sign-up is off by default")
        ok(Client(base).post("signup", form)[0] == 403, "closed: a request is refused")
        ok(learner.post("signups/open", {"open": True})[0] == 403, "a learner cannot switch sign-up on")
        ok(learner.get("signups")[0] == 403, "a learner cannot list sign-up requests")
        ok(admin.post("signups/open", {"open": True})[1].get("open") is True, "admin switches sign-up on")
        ok(Client(base).get("status")[1].get("signup") is True, "the sign-in screen is told to show the link")
        ok(Client(base).post("signup", dict(form, agree=False))[0] == 400, "consent is required")
        st, r = Client(base).post("signup", dict(form, role="admin"))
        ok(st == 400 and r.get("field") == "role", "nobody can ask to be an admin")
        ok(Client(base).post("signup", dict(form, password="chosen-pw-1"))[0] == 200, "a request is received")
        ok(Client(base).post("login", {"email": form["email"], "password": "chosen-pw-1"})[0] == 401, "a password typed on the form never works")
        ok(Client(base).post("signup", dict(form, name="Impostor", phone="0999999999"))[0] == 200, "a second request for the same email gets the same answer")
        taken = dict(form, email="learner1@example.test", name="Somebody Else")
        ok(Client(base).post("signup", taken)[0] == 200, "an email that has an account gets the same answer (no account check)")
        items = admin.get("signups")[1]["items"]
        mine = [x for x in items if x["email"] == form["email"]]
        dup = [x for x in items if x["email"] == "learner1@example.test"]
        ok(len(items) == 2 and len(mine) == 1 and mine[0]["name"] == "New Applicant", "the first request for an email stays (no replacing it)")
        ok(dup and dup[0]["exists"] and not mine[0]["exists"], "the taken email is flagged for the admin")
        ok(all("password" not in json.dumps(x) for x in items), "no password is stored or sent")
        ok(admin.post("signups/decide", {"id": dup[0]["id"], "action": "approve"})[0] == 409, "approving a taken email is refused (no account takeover)")
        ok(learner.post("login", {"email": "learner1@example.test", "password": "learner-pass-1"})[0] == 200, "the existing learner's password still works")
        ok(admin.post("signups/decide", {"id": dup[0]["id"], "action": "reject"})[0] == 200, "admin turns the duplicate down")
        ok(learner.post("signups/decide", {"id": mine[0]["id"], "action": "approve"})[0] == 403, "a learner cannot approve")
        st, r = admin.post("signups/decide", {"id": mine[0]["id"], "action": "approve", "role": "admin"})
        ok(st == 200 and "t=" in (r.get("link") or ""), "admin approves and gets the one-time password link (no email set up)")
        users_now = {u["id"]: u for u in admin.get("bootstrap")[1]["users"]}
        ok(users_now.get(r.get("id"), {}).get("role") == "student", "approved as a student, never as admin")
        ok(Client(base).post("login", {"email": form["email"], "password": "chosen-pw-1"})[0] == 401, "no sign-in before the link is used")
        tok = r["link"].split("t=", 1)[1].split("&", 1)[0]
        ok(Client(base).post("reset", {"token": tok, "password": "owner-pw-123"})[0] == 200, "the email owner sets the password with the link")
        ok(Client(base).post("login", {"email": form["email"], "password": "owner-pw-123"})[0] == 200, "the new person signs in")
        ok(admin.post("signups/decide", {"id": mine[0]["id"], "action": "approve"})[0] == 404, "a request is used once")
        ok(admin.post("signups/open", {"open": False})[1].get("open") is False, "admin switches sign-up off")
        ok(Client(base).post("signup", dict(form, email="late@example.test"))[0] == 403, "off again: requests are refused")
        print("1c. other security checks")
        ok(admin.post("sync", {"upserts": {"users": [{"id": 'x" a="1', "role": "student", "name": "Bad Id"}]}})[0] == 403, "a new record with a strange id is refused")

        print("2. import every sample pack")
        sets = {}
        st, up = admin.post("exam/media-up", {"name": "graph1.png", "data": base64.b64encode(png(40, 30)).decode()})
        ok(st == 200 and media.NAME_RE.match(up.get("src", "")), f"staff attaches a PNG picture → {up.get('src')}")
        pic = {"graph1.png": up.get("src")}
        for path in sorted(glob.glob(os.path.join(ROOT, "tools", "sample_packs", "*.json"))):
            name = os.path.basename(path)[:-5]
            pack = json.load(open(path, encoding="utf-8"))
            before = snapshot(db)
            files = pic if name == "media-all" else None
            if files:
                st, d0 = admin.post("exam/import", {"pack": pack, "dryRun": True})
                ok(d0["counts"].get("needFiles") == ["graph1.png"] and any(r["needsFiles"] for r in d0["rows"]), "media pack without the picture: the item needs a file")
            st, dry = admin.post("exam/import", {"pack": pack, "dryRun": True, "files": files})
            ok(st == 200 and dry.get("ok") and dry["dryRun"] and dry["counts"]["items"] == len(pack["items"]), f"{name}: dry run ok ({dry.get('counts')}) {dry.get('errors') or ''}")
            ok(not dry["counts"]["withProblems"], f"{name}: no item problems " + str([x["problems"] for x in dry.get("rows", []) if x["problems"]]))
            ch, new = compare(before, snapshot(db), {"audit"})
            ok(not ch and not new, f"{name}: dry run writes nothing {ch[:3]} {new}")
            st, imp = admin.post("exam/import", {"pack": pack, "dryRun": False, "rightsOk": True, "files": files})
            ok(st == 200 and imp.get("ok") and imp["added"] == len(pack["items"]) and not imp["already"], f"{name}: imported {imp.get('added')} items → set {imp.get('setId')}")
            after = snapshot(db)
            ch, new = compare(before, after, {"exam_items", "exam_item_versions", "question_sets", "audit"})
            ok(not ch, f"{name}: no existing row changed by the import {ch[:3]}")
            ok(not new, f"{name}: new rows only in exam_items / exam_item_versions / question_sets {new}")
            st, again = admin.post("exam/import", {"pack": pack, "dryRun": False, "rightsOk": True, "files": files})
            ch, new = compare(after, snapshot(db), {"audit"})
            ok(st == 200 and again["already"] and again["added"] == 0 and not ch and not new, f"{name}: importing the same pack again adds nothing")
            items = [json.loads(r[0]) for r in sqlite3.connect(db).execute("SELECT data FROM exam_items WHERE data LIKE ?", (f'%pack:{imp["hash"]}%',))]
            ok(items and all(i["status"] == "review" and i["origin"] == "ai" for i in items), f"{name}: items are status review, origin ai")
            sets[name] = imp["setId"]

        bad = admin.post("exam/import", {"pack": {"format": "deepdistrict-pack", "version": 1, "exam": "nope", "items": []}, "dryRun": True})[1]
        ok(not bad.get("ok") and bad.get("errors"), "a broken pack is refused with reasons")
        rw = json.load(open(os.path.join(ROOT, "tools", "sample_packs", "sat-rw.json")))
        rw["title"] = {"en": "Copy without tick"}
        for x in rw["items"]:                                 # new wording, so the duplicate check does not leave the items out
            x["stem"] = "In this new practice text, " + x["stem"][0].lower() + x["stem"][1:]
            x["passage"] = "(New practice copy.) " + x.get("passage", "")
        nor = admin.post("exam/import", {"pack": rw, "dryRun": True, "rightsOk": False})[1]
        ok(nor.get("ok") and all(not r["problems"] for r in nor["rows"]), f"rights confirmation is a separate tick, not an item problem {nor.get('errors') or [r['problems'] for r in nor.get('rows', []) if r['problems']][:2]}")

        print("3. approve imported sets")
        for name, sid in sets.items():
            st, r = admin.post("exam/import", {"approveSet": sid, "rightsOk": True})
            ok(st == 200 and not r["left"], f"{name}: approved {r.get('approved')} item(s) {r.get('left') or ''}")

        print("4. share link: on/off, window, attempt limit")
        sm = sets["sat-math"]
        ok(learner.post("exam/start", {"setId": sm})[0] == 400, "an unpublished set cannot be started by id")
        ok(learner.get("exam/share?token=nonsense-token-123456")[0] == 404, "an unknown link is refused")
        st, r = admin.post("qset/share", {"id": sm, "newLink": True})
        tok = r["set"]["share"]
        ok(st == 200 and tok, "staff makes a share link")
        st, info = learner.get("exam/share?token=" + tok)
        ok(st == 200 and info["access"]["ok"] and "share" not in info["set"], "learner opens the link: allowed, token not echoed")
        admin.post("qset/share", {"id": sm, "enabled": False})
        st, info = learner.get("exam/share?token=" + tok)
        ok(not info["access"]["ok"] and info["access"]["code"] == "off" and info["access"]["message"]["th"], "set switched off: refused with a bilingual message")
        ok(learner.post("exam/start", {"share": tok})[0] == 400, "set switched off: start refused")
        admin.post("qset/share", {"id": sm, "enabled": True, "opensAt": "2099-01-01T09:00"})
        ok(learner.get("exam/share?token=" + tok)[1]["access"]["code"] == "early", "before the window opens: refused")
        ok(learner.post("exam/start", {"share": tok})[0] == 400, "before the window: start refused")
        ok(learner.post("doc/set-paper", {"setId": sm})[0] != 200, "before the window: the paper cannot be downloaded either")
        admin.post("qset/share", {"id": sm, "opensAt": "", "closesAt": "2020-01-01T09:00"})
        ok(learner.get("exam/share?token=" + tok)[1]["access"]["code"] == "closed", "after the window closes: refused")
        ok(admin.post("qset/share", {"id": sm, "opensAt": "2030-01-02T09:00", "closesAt": "2030-01-01T09:00"})[0] == 400, "closing before opening is rejected")
        admin.post("qset/share", {"id": sm, "opensAt": "", "closesAt": "", "maxAttempts": 1})

        print("5. SAT Math: typed answers, adaptive module 2")
        st, r = learner.post("exam/start", {"share": tok})
        ok(st == 200, "learner starts the shared set through the link")
        aid = r["id"]
        ok(learner.post("exam/start", {"share": tok})[0] == 400, "attempt limit 1: a second start is refused")
        ok(learner.get("exam/share?token=" + tok)[1]["access"]["code"] == "limit", "share page shows the limit is used")

        def run_sat(cli, aid, spr_half):
            v = cli.get("exam/attempt?id=" + aid)[1]
            its = v["sections"][0]["items"]
            ans = {}
            for it in its:
                if it["format"] == "mcq":
                    ans[it["id"]] = choice_index(it, "5")
                elif "4y" in it["stem"]:
                    ans[it["id"]] = spr_half
                else:
                    ans[it["id"]] = ".4"
            ok(answer_section(cli, aid, v, ans)[0] == 200, "module 1 answers saved")
            st, v2 = cli.post("exam/submit", {"id": aid})
            ok(st == 200 and v2["status"] == "active" and v2["current"] == 1, "module 1 submitted, module 2 starts")
            m2 = v2["sections"][1]["items"]
            return v2, m2

        v2, m2 = run_sat(learner, aid, "0.5")
        ok(any("x^2" in i["stem"] for i in m2), "3/3 in module 1 → harder module 2")
        ans = {}
        for it in m2:
            ans[it["id"]] = choice_index(it, "7") if it["format"] == "mcq" else "2.5"
        answer_section(learner, aid, v2, ans)
        st, res = learner.post("exam/submit", {"id": aid})
        r = res.get("result") or {}
        ok(res["status"] == "finished" and r.get("correct") == 5 and r.get("total") == 5, f"SAT Math scored 5/5 (0.5 for 1/2, .4 for 2/5, 2.5 for 5/2) → {r.get('correct')}/{r.get('total')}")
        ok(r.get("route") == "hard" and r.get("estimate"), f"adaptive estimate given ({r.get('estimate')}, route {r.get('route')})")
        admin.post("qset/share", {"id": sm, "maxAttempts": 0})
        for form in ("1/2", ".5"):
            st, r = learner2.post("exam/start", {"share": tok})
            ok(st == 200, f"learner 2 starts again (no limit) to type {form}")
            v2, m2 = run_sat(learner2, r["id"], form)
            res = learner2.post("exam/submit", {"id": r["id"], "answers": {i["id"]: "" for i in m2}})[1]
            res = learner2.post("exam/submit", {"id": r["id"]})[1] if res["status"] == "active" else res
            ok(res["result"]["modules"][0]["correct"] == 3, f"typed answer {form} accepted for 1/2")
        for v, key, want in (("1/2", "1/2", True), (".5", "1/2", True), ("0.5", "1/2", True), ("0.50", "1/2", True), ("2/4", "1/2", True),
                             (".6666", "2/3", True), ("0.667", "2/3", True), ("0.66", "2/3", False), ("-.3333", "-1/3", True), ("3 1/2", "7/2", False),
                             ("123456", "123456", False), ("7/2", "3.5", True)):
            ok(exams.spr_ok(v, [key]) is want, f"spr_ok({v!r}, {key!r}) is {want}")

        print("6. TOEFL Reading: Complete the Words, routing, band estimate")
        tf = sets["toefl-reading"]
        tok2 = admin.post("qset/share", {"id": tf, "newLink": True})[1]["set"]["share"]
        st, r = learner.post("exam/start", {"share": tok2})
        ok(st == 200, "learner starts the TOEFL set through its link")
        aid = r["id"]
        v = learner.get("exam/attempt?id=" + aid)[1]
        ok(v.get("forward") is True, "TOEFL set runs forward-only")
        ans, gaps = {}, 0
        letters = ["ive", "ers", "ten", "els", "ing", "xxxx", "TOMS"]          # 6 of 7 right (case does not matter)
        for it in v["sections"][0]["items"]:
            if it["task"] == "ctw":
                ok("answers" not in it and all(p[0] == "t" or len(p) == 4 for p in it["parts"]), "missing letters are not sent to the browser")
                for p in it["parts"]:
                    if p[0] == "g":
                        ans[f"{it['id']}:{p[3]}"] = letters[p[3]]; gaps += 1
            else:
                for qi, q in enumerate(it["questions"]):
                    right = [c for c in q["choices"] if c.startswith(("New lights", "It stays open"))][0]
                    ans[f"{it['id']}:{qi}"] = str(q["choices"].index(right))
        ok(gaps == 7, "7 damaged words shown")
        answer_section(learner, aid, v, ans)
        v2 = learner.post("exam/submit", {"id": aid})[1]
        ok(v2["status"] == "active" and "Coral" in v2["sections"][1]["items"][0]["title"], "8/9 in module 1 → harder module 2")
        res = learner.post("exam/submit", {"id": aid})[1]
        r = res["result"]
        ok(r["byTask"]["ctw"] == {"c": 6, "t": 7}, f"Complete the Words scored per word: {r['byTask'].get('ctw')}")
        ok(r["correct"] == 8 and r["total"] == 13 and r["band"] == toefl_expect(8, 13) and r["cefr"] and r["approx120"], f"TOEFL band estimate {r['band']} ({r['cefr']}, ≈{r['approx120']})")
        ok(res["review"] and all(k in res["sections"][0]["correct"] for k in ans), "review shows right/wrong per word")

        print("7. other families start and score")
        for name in ("sat-rw", "ielts-reading", "ep-m1", "tgat-english", "alevel-english"):
            t = admin.post("qset/share", {"id": sets[name], "newLink": True})[1]["set"]["share"]
            st, r = learner2.post("exam/start", {"share": t})
            ok(st == 200, f"{name}: learner starts via link")
            res = learner2.post("exam/submit", {"id": r["id"]})[1]
            while res["status"] == "active":
                res = learner2.post("exam/submit", {"id": r["id"]})[1]
            ok(res["status"] == "finished" and res["result"].get("total"), f"{name}: finished and scored ({res['result'].get('total')} marks)")
            if name == "ep-m1":
                ok(len(res["result"].get("bySection") or []) == 2, "EP pack: two timed sections from the pack, scored by section")

        print("8. links can be revoked; notes PDF")
        old = tok
        new = admin.post("qset/share", {"id": sm, "newLink": True})[1]["set"]["share"]
        ok(new != old and learner.get("exam/share?token=" + old)[0] == 404, "New link: the old link stops working")
        admin.post("qset/share", {"id": sm, "linkOff": True})
        ok(learner.get("exam/share?token=" + new)[0] == 404, "Link off: the link stops working")
        st, p = admin.post("doc/paper", {"setId": sm, "handout": True})
        ok(st == 200 and p.get("handout") and p["code"].startswith("DD-") and not p["withKey"], "notes PDF payload has the notes and a verify code")
        ok(all("answer" not in i and "accept" not in i for i in p["items"]), "notes PDF: questions without answers")
        ok(admin.get("verify?c=" + p["code"])[1].get("valid"), "notes PDF code verifies")
        lst = admin.get("qset/list")[1]["items"]
        ok(all(x.get("enabled") is not None for x in lst) and any(x.get("hasNotes") for x in lst), "set list shows on/off and notes")

        print("9. media, duplicates, blueprints, present mode, student / teacher PDFs")
        st, r = admin.post("exam/media-up", {"name": "x.png", "data": base64.b64encode(b"GIF89a" + b"0" * 100).decode()})
        ok(st == 400, f"a picture with the wrong first bytes is refused ({r.get('error')})")
        st, r = admin.post("exam/media-up", {"name": "x.png", "data": base64.b64encode(b"\x89PNG\r\n\x1a\n" + b"0" * (2 * 1024 * 1024 + 10)).decode()})
        ok(st == 400, f"a picture over 2 MB is refused ({r.get('error')})")
        ok(learner.post("exam/media-up", {"name": "x.png", "data": base64.b64encode(png(2, 2)).decode()})[0] == 403, "learners cannot upload pictures")
        ok(learner.get("exam/media?f=" + pic["graph1.png"])[0] == 200 and admin.get("exam/media?f=" + pic["graph1.png"])[1].get("data", "").startswith("data:image/png;base64,"), "pictures are served to signed-in users as data URLs")
        ok(Client(base).get("exam/media?f=" + pic["graph1.png"])[0] in (401, 403), "pictures are not served without signing in")
        ok(admin.get("exam/media?f=../deepdistrict.db")[0] in (400, 404), "the picture route only serves stored picture names")
        mp = json.load(open(os.path.join(ROOT, "tools", "sample_packs", "media-all.json"), encoding="utf-8"))
        mp["title"] = {"en": "Media pack from a zip", "th": "ชุดจาก zip"}
        for x in mp["items"]:
            x["stem"] = x["stem"].replace("?", " (zip copy)?") + " Zip copy."
        zb = io.BytesIO()
        with zipfile.ZipFile(zb, "w") as z:
            z.writestr("pack.json", json.dumps(mp))
            z.writestr("images/graph1.png", png(30, 20))
            z.writestr("images/notes.txt", "not a picture")
        st, zr = upload_zip(admin, zb.getvalue(), piece=2000)
        ok(st == 200 and zr.get("pack", {}).get("title") and "graph1.png" in zr.get("files", {}), f"zip pack read in pieces: pack.json + images ({list(zr.get('files', {}))}, skipped {zr.get('skipped')})")
        dry = admin.post("exam/import", {"pack": zr.get("pack"), "files": zr.get("files"), "dryRun": True})[1]
        ok(dry.get("ok") and not dry["counts"].get("needFiles") and not dry["counts"]["withProblems"], f"zip pack: every picture attached, no problems {dry.get('errors') or ''}")
        for evil in ("../evil.png", "/abs/evil.png", "images/../../evil.png", "C:/evil.png"):
            zb = io.BytesIO()
            with zipfile.ZipFile(zb, "w") as z:
                z.writestr("pack.json", json.dumps(mp))
                z.writestr(evil, png(2, 2))
            st, r = upload_zip(admin, zb.getvalue())
            ok(st == 400 and "unsafe" in (r.get("error") or ""), f"zip-slip refused: {evil}")
        ok(not os.path.exists(os.path.join(tmp, "evil.png")) and not os.path.exists(os.path.join(os.path.dirname(tmp), "evil.png")), "nothing was written outside the data folder")
        ok(upload_zip(admin, b"not a zip")[0] == 400, "a file that is not a zip is refused")

        ep = json.load(open(os.path.join(ROOT, "tools", "sample_packs", "ep-m1.json"), encoding="utf-8"))
        ep["title"] = {"en": "EP copy with one new question", "th": "สำเนา"}
        ep["items"][1] = dict(ep["items"][1], stem="She ______ to her school by bus every morning.")
        ep["items"].append(dict(ep["items"][0], stem="My sister is very ______. She always shares her lunch with friends."))
        before = snapshot(db)
        st, d = admin.post("exam/import", {"pack": ep, "dryRun": True})
        rows = d.get("rows", [])
        ok(d["counts"].get("dupExact") == 3 and d["counts"].get("dupNear") == 1, f"duplicates: 3 already in the bank, 1 near ({d['counts'].get('dupExact')}, {d['counts'].get('dupNear')})")
        near = [x["id"] for x in rows if (x.get("dup") or {}).get("match") == "near"]
        st, imp = admin.post("exam/import", {"pack": ep, "dryRun": False, "rightsOk": True, "skip": near})
        ok(st == 200 and imp.get("added") == 1, f"import with the near duplicate ticked 'skip': only the new question is added ({imp.get('added')})")
        ch, new = compare(before, snapshot(db), {"exam_items", "exam_item_versions", "question_sets", "audit"})
        ok(not ch, f"duplicates: no existing item changed {ch[:3]}")

        bp = {"name": "Test blueprint", "data": {"exam": "ep", "parts": [{"name": "Grammar", "count": 10}], "cefr": {"A2": 60, "B1": 40}}}
        st, r = admin.post("exam/blueprints", bp)
        ok(st == 200 and r.get("item", {}).get("id", "").startswith("bp"), f"blueprint saved {r.get('error') or ''}")
        bid = r.get("item", {}).get("id")
        lst = admin.get("exam/blueprints")[1].get("items", [])
        ok(any(x["id"] == bid and x["data"]["cefr"]["A2"] == 60 for x in lst), "blueprint listed with its data")
        st, r = admin.post("exam/blueprints", dict(bp, data={"exam": "ep", "parts": []}))
        ok(len([x for x in admin.get("exam/blueprints")[1]["items"] if x["name"] == "Test blueprint"]) == 1, "saving the same name replaces it")
        ok(learner.get("exam/blueprints")[0] == 403, "learners cannot read blueprints")
        ok(admin.post("exam/blueprints", {"delete": bid})[0] == 200 and not admin.get("exam/blueprints")[1]["items"], "blueprint deleted")
        back = admin.get("backup")[1]
        ok("examBlueprints" in back and pic["graph1.png"] in (back.get("examMedia") or {}), "backup carries blueprints and pictures")

        ms = sets["media-all"]
        admin.post("exam/import", {"approveSet": ms, "rightsOk": True})
        st, pr = admin.get("exam/present?set=" + ms)
        keys = set(walk(pr))
        ok(st == 200 and len(pr.get("items", [])) == 6, f"present: the set's {len(pr.get('items', []))} questions")
        ok(not keys & {"answer", "accept", "answers", "explanation", "wrongWhy", "theory", "translation", "model", "rubric", "imagePrompt"}, f"present: no answers or reasons in the data {keys & {'answer', 'accept', 'explanation', 'wrongWhy', 'model'}}")
        ok(any(m["type"] == "image" for i in pr["items"] for m in i.get("media") or []) and pr.get("sections"), "present: media and sections are there")
        st, pk = admin.get("exam/present-key?set=" + ms)
        ok(st == 200 and any("wrongWhy" in i and "theory" in i and "translation" in i for i in pk["items"]) and any(i.get("model") for i in pk["items"]), "answer screen: answers, reasons, theory, translation and model answers")
        ok(learner.get("exam/present?set=" + ms)[0] == 403 and learner.get("exam/present-key?set=" + ms)[0] == 403, "present mode is staff only")
        st, sp = admin.post("doc/paper", {"setId": ms, "edition": "student", "lines": 8})
        ok(st == 200 and sp["answerSheet"] and sp["lines"] == 8 and not sp["withKey"] and sp.get("sections"), "student PDF: answer sheet, 8 writing lines, sections")
        ok(not set(walk(sp["items"])) & {"answer", "accept", "explanation", "wrongWhy", "model", "rubric", "imagePrompt"}, "student PDF: no answers or reasons")
        ok(any(m.get("data", "").startswith("data:image/png") for i in sp["items"] for m in i.get("media") or []), "student PDF: the picture travels as a data URL")
        ok(any(i.get("format") == "written" and i.get("marks") == 4 for i in sp["items"]), "student PDF: the written question shows its marks")
        st, tp = admin.post("doc/paper", {"setId": ms, "edition": "teacher"})
        ok(st == 200 and tp["withKey"] and any(i.get("wrongWhy") and i.get("theory") for i in tp["items"]) and any(i.get("model") and i.get("rubric") for i in tp["items"]), "teacher PDF: answers, reasons, theory, model answer and rubric")
        st, hp = admin.post("doc/paper", {"setId": ms, "handout": True})
        ok(st == 200 and hp.get("handoutMedia") and hp["handoutMedia"][0]["type"] == "chart", "notes PDF: the figure for the notes is there")
        st, r = learner.post("exam/start", {"share": admin.post("qset/share", {"id": ms, "newLink": True})[1]["set"]["share"]})
        v = learner.get("exam/attempt?id=" + r["id"])[1]
        its = [i for s_ in v["sections"] for i in s_.get("items") or []]
        ok(its and not set(walk(its)) & {"answer", "accept", "wrongWhy", "model", "rubric", "imagePrompt"}, "learner view: no answers, reasons or image prompts")
        ok(sorted(len(i.get("choices") or []) for i in pr["items"]) == [0, 3, 4, 4, 4, 5], f"3-, 4- and 5-option questions and a written question ({sorted(len(i.get('choices') or []) for i in pr['items'])})")
    finally:
        srv.terminate()
        try:
            srv.wait(10)
        except subprocess.TimeoutExpired:
            srv.kill()
        log.close()
    print()
    if FAILS:
        print(f"{len(FAILS)} check(s) FAILED (server log: {os.path.join(tmp, 'server.log')})")
        sys.exit(1)
    print("All checks passed.")


def png(w, h):
    """A small valid PNG (solid colour), made here so the test needs no picture files."""
    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    raw = b"".join(b"\x00" + b"\xd0\x30\x30" * w for _ in range(h))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")


def walk(x):
    """Every key anywhere in a JSON value."""
    if isinstance(x, dict):
        for k, v in x.items():
            yield k
            yield from walk(v)
    elif isinstance(x, list):
        for v in x:
            yield from walk(v)


def upload_zip(cli, raw, piece=6 * 1024 * 1024):
    b = base64.b64encode(raw).decode()
    parts = [b[i:i + piece] for i in range(0, len(b), piece)] or [""]
    uid = os.urandom(8).hex()
    for i, p in enumerate(parts):
        st, r = cli.post("exam/media-up", {"upload": uid, "index": i, "total": len(parts), "data": p})
        if st != 200 or i == len(parts) - 1:
            return st, r
    return st, r


def unit_checks():
    print("0. media checks (no server)")
    svg, removed = media.sanitize_svg('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 10 10" onload="alert(1)">'
                                      '<script>alert(1)</script><style>*{}</style><foreignObject><div>x</div></foreignObject>'
                                      '<a href="https://evil.test"><rect width="5" height="5" onclick="x()"/></a>'
                                      '<image href="data:image/png;base64,AAAA" xlink:href="https://evil.test/a.png"/>'
                                      '<use href="https://evil.test/#x"/><rect fill="url(https://evil.test/x)" stroke="url(#ok)"/><circle r="3" fill="red"/></svg>')
    low = svg.lower()
    for bad in ("script", "onload", "onclick", "foreignobject", "<style", "evil.test", "data:", "xlink", "alert"):
        ok(bad not in low, f"svg sanitiser removes {bad}")
    ok("<circle" in svg and 'url(#ok)' in svg, "svg sanitiser keeps safe shapes and local url(#id)")
    for txt, why in (('<!DOCTYPE svg [<!ENTITY x "y">]><svg viewBox="0 0 1 1"/>', "doctype / entities"), ("<html/>", "not an svg"),
                     ('<svg viewBox="0 0 1 1">' + "<g/>" * 40000 + "</svg>", "over 150 KB"), ("<svg><rect/></svg>", "no viewBox or size")):
        try:
            media.sanitize_svg(txt)
            ok(False, f"svg refused: {why}")
        except media.MediaError:
            ok(True, f"svg refused: {why}")
    t, p = media.clean_table({"type": "table", "header": ["a", "b"], "rows": [["1", "2"], ["3"]]})
    ok(t["rows"] and p, f"table: a short row is reported ({p})")
    c, p = media.clean_chart({"type": "chart", "chart": "bar", "title": "Test", "labels": ["a", "b"], "series": [{"name": "s", "values": [1, 2]}]})
    ok(c["chart"] == "bar" and not p, "chart: a good bar chart passes")
    for bad in ({"chart": "radar", "labels": ["a"], "series": [{"values": [1]}]}, {"chart": "bar", "labels": ["a", "b"], "series": [{"values": [1, "x"]}]}):
        try:
            _, p = media.clean_chart(dict(bad, type="chart"))
            ok(bool(p), f"chart: {bad['chart']} with bad data is reported ({p})")
        except media.MediaError as e:
            ok(True, f"chart: bad chart refused ({e})")
    ok(media.sniff(png(2, 2)) == "png" and media.sniff(b"GIF89a....") is None and media.sniff(b"<svg></svg>") is None, "pictures are recognised by their first bytes")
    bank = [{"id": "b1", "kind": "m1", "stem": "She goes to school by bus every morning with her friends.", "choices": ["goes", "go", "going", "gone"]}]
    new = [{"id": "n1", "kind": "m1", "stem": "She  GOES to school by bus, every morning with her friends!", "choices": ["goes", "go", "going", "gone"]},
           {"id": "n2", "kind": "m1", "stem": "She goes to school by bus every morning with her best friends.", "choices": ["goes", "go", "going", "gone"]},
           {"id": "n3", "kind": "m1", "stem": "Which planet is the largest?", "choices": ["Jupiter", "Mars", "Venus", "Earth"]}]
    d = packs.duplicates(None, new, bank=bank)
    ok(d.get("n1", {}).get("match") == "exact", "duplicate: same words with other case / punctuation is exact")
    ok(d.get("n2", {}).get("match") == "near" and d["n2"]["score"] >= 0.8, f"duplicate: one extra word is near ({d.get('n2')})")
    ok("n3" not in d, "duplicate: a different question is not flagged")
    big = [{"id": f"b{i}", "kind": "m1", "stem": f"Item number {i} asks about topic {i % 97} and detail {i * 7 % 1013} today", "choices": ["a", "b", "c", "d"]} for i in range(10000)]
    t0 = time.time()
    packs.duplicates(None, [{"id": "q", "kind": "m1", "stem": "Item number 5 asks about topic 5 and detail 35 today", "choices": ["a", "b", "c", "d"]}] * 1, bank=big)
    ok(time.time() - t0 < 5, f"duplicate check against 10,000 items is fast ({time.time() - t0:.2f}s)")
    it = {"id": "s", "kind": "m1", "choices": ["w", "x", "y", "z", "v"], "answer": 2, "wrongWhy": [{"en": c} for c in "wxyzv"], "translation": {"choices": list("WXYZV")}}
    import random
    sh = exams.shuffle_item(it, random.Random(3))
    ok(sh["choices"][sh["answer"]] == "y" and all(w["en"] == c for w, c in zip(sh["wrongWhy"], sh["choices"])) and [c.upper() for c in sh["choices"]] == sh["translation"]["choices"],
       "5-choice shuffle keeps the answer, reasons and translations with their option")


def toefl_expect(c, t):
    return exams.toefl_band(round(100 * c / t))


if __name__ == "__main__":
    unit_checks()
    main()
