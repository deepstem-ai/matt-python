"""Import from AI: a DeepDistrict "pack" (JSON written by Claude / ChatGPT from our prompt) becomes bank items + one question set.

Pack (docs/AI-PACK-TEMPLATE.md):
  {"format": "deepdistrict-pack", "version": 1, "title": {"en", "th"}, "exam": "sat-rw" | "sat-m" | "ielts-r" | "toefl-r" | "m1" | "ep" |
   "tgat" | "alevel" | "custom", "level": "M1" | "M2" | "M4" (ep / m1 only), "minutes": 60, "note": {"en", "th"},
   "notes": "lesson notes (markdown-lite)" or {"en", "th"}, "navigation": "free" | "forward",
   "sections": [{"id", "title": {"en", "th"}, "minutes", "route": "easier" | "harder"}], "items": [{... item, "section": "<id>"}]}

Rules kept here:
  * every item goes through exams.clean_item (the same checks as the bank); problems are listed, never hidden
  * imported items are status "review", origin "ai"; "original content" (rightsOk) only when a teacher ticks it
  * ids come from the pack's content hash, so importing the same pack again adds nothing
  * nothing that already exists is changed: only new exam_items / exam_item_versions / question_sets rows are written
"""

import hashlib
import json
import secrets

import exams
import qsets

EXAMS = {   # pack exam → (item kind, set "exam" label key)
    "sat-rw": ("sat", "sat"), "sat-m": ("sat-m", "sat-m"), "ielts-r": ("ielts-r", "ielts"), "toefl-r": ("toefl-r", "toefl-r"),
    "m1": ("m1", None), "ep": ("m1", None), "tgat": ("m1", "tgat"), "alevel": ("m1", "alevel"), "custom": ("m1", "custom"),
}
LEVELS = {"M1": "ep-m1", "M2": "ep-m2", "M4": "ep-m4"}
PART_ALIAS = {"dialogue": "conversation", "dialogue-completion": "conversation", "cloze-mcq": "cloze", "error-id": "error", "ordering": "paragraph",
              "sentence-ordering": "paragraph", "text-completion": "text-completion"}
MAX_ITEMS = 300


def _hash(*parts):
    return hashlib.sha1("|".join(str(p) for p in parts).encode("utf-8")).hexdigest()[:14]


def pack_hash(pack):
    return _hash(json.dumps(pack, sort_keys=True, ensure_ascii=False, separators=(",", ":")))


def _bi(v, n):
    if isinstance(v, str):
        v = {"en": v}
    v = v if isinstance(v, dict) else {}
    return {"en": str(v.get("en") or "").strip()[:n], "th": str(v.get("th") or "").strip()[:n]}


def program_of(pack):
    ex = pack.get("exam")
    if ex in ("m1", "ep"):
        return LEVELS.get(str(pack.get("level") or "M1").upper(), "ep-m1")
    return EXAMS[ex][1]


def _raw_item(pack, raw, n, h, rights):
    """A pack item → the bank's item shape (kind, program, part filled in from the pack)."""
    kind = EXAMS[pack["exam"]][0]
    r = dict(raw)
    r.update({"kind": kind, "id": "x" + _hash(h, n), "status": "review", "origin": "ai", "rightsOk": bool(rights),
              "tags": ["imported", "pack:" + h] + [str(t)[:30] for t in (raw.get("tags") or []) if str(t).strip()][:5]})
    if kind == "m1":
        r["program"] = program_of(pack)
        if not raw.get("subject"):
            r["subject"] = "eng"
        if raw.get("type") == "fill" or raw.get("format") == "fill":
            r["format"] = "fill"
        part = raw.get("part") or PART_ALIAS.get(str(raw.get("type") or ""), raw.get("type"))
        r["part"] = part if part in exams.M1_PARTS else ""
        if raw.get("lang") not in ("en", "th"):
            r["lang"] = "en" if r["subject"] == "eng" else ""
    if kind == "sat-m" and raw.get("type") in ("spr", "mcq") and not raw.get("format"):
        r["format"] = raw["type"]
    return r


def check(pack, rights=False):
    """Validate a pack without saving. Returns (plan, report): plan is None when the pack cannot be imported."""
    errors = []
    if not isinstance(pack, dict):
        return None, {"ok": False, "errors": ["the file is not a JSON object — paste the whole pack, starting with {"]}
    if pack.get("format") != "deepdistrict-pack":
        errors.append('"format" must be "deepdistrict-pack"')
    if pack.get("version") != 1:
        errors.append('"version" must be 1')
    if pack.get("exam") not in EXAMS:
        errors.append('"exam" must be one of: ' + ", ".join(EXAMS))
    title = _bi(pack.get("title"), 120)
    if not title["en"]:
        errors.append('"title" needs at least an English name: {"en": "...", "th": "..."}')
    raw_items = pack.get("items")
    if not isinstance(raw_items, list) or not raw_items:
        errors.append('"items" must be a non-empty list')
        raw_items = []
    if len(raw_items) > MAX_ITEMS:
        errors.append(f"at most {MAX_ITEMS} items in one pack (this one has {len(raw_items)}) — split it")
    secs_in = pack.get("sections") if isinstance(pack.get("sections"), list) else []
    sections, ids = [], set()
    for i, x in enumerate(secs_in[:12]):
        if not isinstance(x, dict):
            errors.append(f"section {i + 1} is not an object"); continue
        sid = str(x.get("id") or f"s{i + 1}")[:20]
        if sid in ids:
            errors.append(f'section id "{sid}" is used twice')
        ids.add(sid)
        route = x.get("route") if x.get("route") in ("easier", "harder") else None
        if route and not sections:
            errors.append(f'section "{sid}": the first section cannot be an easier/harder version (it has no module before it)')
        t = _bi(x.get("title"), 120)
        try:
            minutes = max(0, min(240, int(x.get("minutes") or 0)))
        except (TypeError, ValueError):
            minutes = 0
        sections.append({"key": sid, "title": t["en"] or f"Part {i + 1}", "titleTh": t["th"], "minutes": minutes or None, "route": route, "ids": []})
    if len(secs_in) > 12:
        errors.append("at most 12 sections")
    if pack.get("exam") not in EXAMS or errors and not raw_items:
        return None, {"ok": False, "errors": errors}
    h = pack_hash(pack)
    items, rows, fatal = [], [], []
    for n, raw in enumerate(raw_items[:MAX_ITEMS]):
        if not isinstance(raw, dict):
            fatal.append(f"item {n + 1}: not an object"); continue
        sec = str(raw.get("section") or "")
        if sections and sec not in ids:
            fatal.append(f'item {n + 1}: "section" must be one of {sorted(ids)}')
        try:
            it, probs = exams.clean_item(_raw_item(pack, raw, n, h, rights))
        except (ValueError, TypeError, KeyError) as e:
            fatal.append(f"item {n + 1}: {e}"); continue
        probs = [p for p in probs if not p.startswith("confirm the content is original")]
        items.append((it, sec))
        label = (it.get("stem") or it.get("title") or it.get("prompt") or (it.get("text") or "")[:90] or "")[:90]
        rows.append({"n": n + 1, "id": it["id"], "kind": it["kind"], "label": label, "type": it.get("format") or it.get("task") or it.get("part") or "",
                     "section": sec, "problems": probs})
    errors += fatal
    for it, sec in items:
        for x in sections:
            if x["key"] == sec:
                x["ids"].append(it["id"])
    if sections and any(not x["ids"] for x in sections):
        errors.append("every section needs at least one item: " + ", ".join(x["key"] for x in sections if not x["ids"]))
    kind = EXAMS.get(pack.get("exam"), ("m1",))[0]
    try:
        minutes = max(0, min(240, int(pack.get("minutes") or 0))) or None
    except (TypeError, ValueError):
        minutes = None
    notes = pack.get("notes")
    notes = _bi(notes, 20000) if notes else None
    if notes and not (notes["en"] or notes["th"]):
        notes = None
    its = [i for i, _ in items]
    plan = {"hash": h, "kind": kind, "exam": pack.get("exam"), "program": program_of(pack) if pack.get("exam") in EXAMS else None, "title": title,
            "note": _bi(pack.get("note"), 200), "minutes": minutes, "notes": notes, "sections": sections, "items": its,
            "forward": pack.get("navigation") == "forward" or (pack.get("navigation") != "free" and kind == "toefl-r")}
    by = {}
    for r in rows:
        by[r["type"] or r["kind"]] = by.get(r["type"] or r["kind"], 0) + 1
    report = {"ok": not errors, "errors": errors[:40], "hash": h, "kind": kind, "exam": pack.get("exam"), "title": title, "minutes": minutes,
              "counts": {"items": len(its), "questions": qsets.questions(its, kind), "byType": by, "withProblems": sum(1 for r in rows if r["problems"])},
              "sections": [{k: x[k] for k in ("key", "title", "titleTh", "minutes", "route")} | {"count": len(x["ids"])} for x in sections],
              "rows": rows, "hasNotes": bool(notes), "forward": plan["forward"],
              "preview": [exams._public_item(i, True) for i in its[:3]]}
    return (plan if not errors else None), report


def run(con, me, pack, dry=True, rights=False):
    """Check (dry run) or import a pack. Importing twice adds nothing the second time."""
    plan, rep = check(pack, rights)
    sid = "q" + _hash(rep.get("hash"), "set") if rep.get("hash") else None
    old = qsets.get(con, sid) if sid else None
    rep.update({"dryRun": bool(dry), "setId": sid, "already": bool(old), "added": 0})
    if old:
        rep["alreadyArchived"] = bool(old.get("archived"))
    if dry or not plan or old:
        return rep
    pairs = []
    for it in plan["items"]:
        have = exams.get_item(con, it["id"])
        if have:                                             # imported before (e.g. set archived): use it as it is
            pairs.append([have["id"], have["version"]])
            continue
        exams.save_item(con, it, me["id"])
        pairs.append([it["id"], it["version"]])
        rep["added"] += 1
    s = {"id": sid, "owner": me["id"], "ownerName": me.get("name", ""), "createdAt": exams.iso(), "seed": int(_hash(sid), 16) % (2 ** 48), "variant": 1,
         "title": plan["title"]["en"], "titleTh": plan["title"]["th"], "kind": plan["kind"], "exam": plan["program"], "source": "import", "packHash": plan["hash"],
         "published": False, "enabled": True, "minutes": plan["minutes"], "note": plan["note"]["en"] or plan["note"]["th"], "items": pairs}
    if plan["notes"]:
        s["notes"] = plan["notes"]
    if plan["sections"]:
        s["sections"] = plan["sections"]
    if plan["forward"]:
        s["forward"] = True
    qsets.put(con, s)
    rep["setId"] = s["id"]
    return rep


def approve_set(con, me, s, rights=False):
    """Approve every item of an imported set that passes the bank's checks; the set then points at the approved versions."""
    done, left = 0, []
    pairs = []
    for iid, _ver in s["items"]:
        it = exams.get_item(con, iid)
        if not it:
            continue
        if it["status"] != "approved" and it["status"] != "retired":
            raw = dict(it, rightsOk=bool(it.get("rightsOk") or rights))
            new, probs = exams.clean_item(raw, it)
            if not probs:
                new["status"] = "approved"
                done += 1
            exams.save_item(con, new, me["id"])
            it = new
            if probs:
                left.append({"id": iid, "label": (it.get("stem") or it.get("title") or it.get("text") or "")[:80], "problems": probs})
        pairs.append([it["id"], it["version"]])
    s["items"] = pairs
    qsets.put(con, s)
    return {"approved": done, "left": left}


def new_token():
    return secrets.token_urlsafe(18)
