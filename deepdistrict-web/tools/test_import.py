"""End-to-end test of "Import from AI" packs, SAT Math / TOEFL Reading scoring and question-set share links.

    python3 tools/test_import.py

Starts its own server on a free local port with DD_DATA_DIR pointing at a new temporary folder (a fresh, empty
database — never the centre's data), signs up a test admin through /api/setup, adds one test learner, imports every
pack in tools/sample_packs/ and checks: dry run, duplicate import, that no existing table row is changed by an import,
SAT typed-answer equivalents (1/2 = .5 = 0.5), Complete-the-Words scoring, adaptive module 2, share link on/off,
time window and attempt limit, learner access through the link, staff-only routes and the notes PDF payload.
Standard library only. Exit code 0 = all passed.
"""

import glob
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
import exams  # noqa: E402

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
    tmp = tempfile.mkdtemp(prefix="dd-import-test-")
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
        users = [{"id": "utest01learner", "role": "student", "name": "Learner One", "email": "learner1@example.test", "password": "learner-pass-1", "active": True},
                 {"id": "utest02learner", "role": "student", "name": "Learner Two", "email": "learner2@example.test", "password": "learner-pass-2", "active": True}]
        st, r = admin.post("sync", {"upserts": {"users": users}})
        ok(st == 200, "two test learners added " + (r.get("error") or ""))
        ok(learner.post("login", {"email": "learner1@example.test", "password": "learner-pass-1"})[0] == 200, "learner 1 signs in")
        ok(learner2.post("login", {"email": "learner2@example.test", "password": "learner-pass-2"})[0] == 200, "learner 2 signs in")
        ok(learner.post("exam/import", {"pack": {}, "dryRun": True})[0] == 403, "learners cannot use exam/import (staff only)")

        print("2. import every sample pack")
        sets = {}
        for path in sorted(glob.glob(os.path.join(ROOT, "tools", "sample_packs", "*.json"))):
            name = os.path.basename(path)[:-5]
            pack = json.load(open(path, encoding="utf-8"))
            before = snapshot(db)
            st, dry = admin.post("exam/import", {"pack": pack, "dryRun": True})
            ok(st == 200 and dry.get("ok") and dry["dryRun"] and dry["counts"]["items"] == len(pack["items"]), f"{name}: dry run ok ({dry.get('counts')}) {dry.get('errors') or ''}")
            ok(not dry["counts"]["withProblems"], f"{name}: no item problems " + str([x["problems"] for x in dry.get("rows", []) if x["problems"]]))
            ch, new = compare(before, snapshot(db), {"audit"})
            ok(not ch and not new, f"{name}: dry run writes nothing {ch[:3]} {new}")
            st, imp = admin.post("exam/import", {"pack": pack, "dryRun": False, "rightsOk": True})
            ok(st == 200 and imp.get("ok") and imp["added"] == len(pack["items"]) and not imp["already"], f"{name}: imported {imp.get('added')} items → set {imp.get('setId')}")
            after = snapshot(db)
            ch, new = compare(before, after, {"exam_items", "exam_item_versions", "question_sets", "audit"})
            ok(not ch, f"{name}: no existing row changed by the import {ch[:3]}")
            ok(not new, f"{name}: new rows only in exam_items / exam_item_versions / question_sets {new}")
            st, again = admin.post("exam/import", {"pack": pack, "dryRun": False, "rightsOk": True})
            ch, new = compare(after, snapshot(db), {"audit"})
            ok(st == 200 and again["already"] and again["added"] == 0 and not ch and not new, f"{name}: importing the same pack again adds nothing")
            items = [json.loads(r[0]) for r in sqlite3.connect(db).execute("SELECT data FROM exam_items WHERE data LIKE ?", (f'%pack:{imp["hash"]}%',))]
            ok(items and all(i["status"] == "review" and i["origin"] == "ai" for i in items), f"{name}: items are status review, origin ai")
            sets[name] = imp["setId"]

        bad = admin.post("exam/import", {"pack": {"format": "deepdistrict-pack", "version": 1, "exam": "nope", "items": []}, "dryRun": True})[1]
        ok(not bad.get("ok") and bad.get("errors"), "a broken pack is refused with reasons")
        nor = admin.post("exam/import", {"pack": json.load(open(os.path.join(ROOT, "tools", "sample_packs", "sat-rw.json"))) | {"title": {"en": "Copy without tick"}}, "dryRun": True, "rightsOk": False})[1]
        ok(nor.get("ok") and all(not r["problems"] for r in nor["rows"]), "rights confirmation is a separate tick, not an item problem")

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


def toefl_expect(c, t):
    return exams.toefl_band(round(100 * c / t))


if __name__ == "__main__":
    main()
