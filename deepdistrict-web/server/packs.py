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
import math
import re
import secrets
import unicodedata

import exams
import media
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


def _raw_item(pack, raw, n, h, rights, stimuli=None, files=None):
    """A pack item → the bank's item shape (kind, program, part filled in from the pack)."""
    kind = EXAMS[pack["exam"]][0]
    r = dict(raw)
    st = (stimuli or {}).get(str(raw.get("stimulus") or ""))
    if st:                                                   # a shared passage / table / chart used by several items
        if st.get("passage") and not raw.get("passage"):
            r["passage"] = st["passage"]
        own = raw.get("media") if isinstance(raw.get("media"), list) else ([raw["media"]] if isinstance(raw.get("media"), dict) else [])
        r["media"] = list(st.get("media") or []) + own
    if files and isinstance(r.get("media"), list):         # pictures attached in the preview or carried in a zip
        r["media"] = [dict(m, src=files[media.file_name(m.get("file"))]) if isinstance(m, dict) and m.get("type") == "image"
                      and media.file_name(m.get("file")) in files else m for m in r["media"]]
    r.update({"kind": kind, "id": "x" + _hash(h, n), "status": "review", "origin": "ai", "rightsOk": bool(rights),
              "tags": ["imported", "pack:" + h] + [str(t)[:30] for t in (raw.get("tags") or []) if str(t).strip()][:5]})
    if kind == "m1":
        r["program"] = program_of(pack)
        if not raw.get("subject"):
            r["subject"] = "eng"
        t = raw.get("format") or raw.get("type")
        if t == "fill":
            r["format"] = "fill"
        elif t in ("written", "short", "calc", "proof", "essay"):     # answered in writing, marked by a teacher
            r["format"] = "written"
            r.setdefault("answerFormat", t)
        part = raw.get("part") or PART_ALIAS.get(str(raw.get("type") or ""), raw.get("type"))
        r["part"] = part if part in exams.M1_PARTS else ""
        if raw.get("lang") not in ("en", "th"):
            r["lang"] = "en" if r["subject"] == "eng" else ""
    if kind == "sat-m" and raw.get("type") in ("spr", "mcq") and not raw.get("format"):
        r["format"] = raw["type"]
    return r


def _stimuli(pack, errors):
    out = {}
    for i, x in enumerate((pack.get("stimuli") if isinstance(pack.get("stimuli"), list) else [])[:40]):
        if not isinstance(x, dict) or not str(x.get("id") or "").strip():
            errors.append(f"stimulus {i + 1}: needs an \"id\" that items name in \"stimulus\"")
            continue
        m = x.get("media") if isinstance(x.get("media"), list) else ([x["media"]] if isinstance(x.get("media"), dict) else [])
        out[str(x["id"]).strip()] = {"passage": str(x.get("passage") or "")[:4000], "media": m}
    return out


def check(pack, rights=False, con=None, files=None, skip=None):
    """Validate a pack without saving. Returns (plan, report): plan is None when the pack cannot be imported.
    con: compare with the item bank (exact copies are left out, near copies are flagged); files: {pack file name: stored
    picture}; skip: ids of near copies the teacher chose to leave out."""
    errors, warnings = [], []
    files = files if isinstance(files, dict) else {}
    skip = set(skip or [])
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
    stimuli = _stimuli(pack, errors)
    items, rows, fatal = [], [], []
    for n, raw in enumerate(raw_items[:MAX_ITEMS]):
        if not isinstance(raw, dict):
            fatal.append(f"item {n + 1}: not an object"); continue
        sec = str(raw.get("section") or "")
        if sections and sec not in ids:
            fatal.append(f'item {n + 1}: "section" must be one of {sorted(ids)}')
        if raw.get("stimulus") and str(raw["stimulus"]) not in stimuli:
            fatal.append(f'item {n + 1}: "stimulus" "{raw["stimulus"]}" is not in "stimuli"')
        try:
            it, probs = exams.clean_item(_raw_item(pack, raw, n, h, rights, stimuli, files))
        except (ValueError, TypeError, KeyError) as e:
            fatal.append(f"item {n + 1}: {e}"); continue
        probs = [p for p in probs if not p.startswith("confirm the content is original")]
        items.append((it, sec))
        label = (it.get("stem") or it.get("title") or it.get("prompt") or (it.get("text") or "")[:90] or "")[:90]
        qs = it.get("questions") if it["kind"] == "toefl-r" and it.get("task") != "ctw" else None
        row = {"n": n + 1, "id": it["id"], "kind": it["kind"], "label": label, "type": it.get("format") or it.get("task") or it.get("part") or "",
               "part": it.get("part") or it.get("task") or it.get("domain") or "", "section": sec, "problems": probs,
               "q": qsets.questions([it], it["kind"]) if it["kind"] in ("toefl-r", "ielts-r") else 1,
               "media": [m["type"] for m in it.get("media") or []],
               "needsFiles": [m.get("file") for m in it.get("media") or [] if m["type"] == "image" and not m.get("src")],
               "stimulus": str(raw.get("stimulus") or "")}
        row.update({k: it[k] for k in exams.TAG_KEYS if it.get(k)})
        if qs:                                               # per-question tags (TOEFL / IELTS) for the CEFR and coverage checks
            row["qtags"] = [{k: q[k] for k in exams.TAG_KEYS if q.get(k)} for q in qs]
        elif it["kind"] == "ielts-r":
            row["qtags"] = [{k: q[k] for k in exams.TAG_KEYS if q.get(k)} for g in it["groups"] for q in g["questions"]]
        rows.append(row)
    errors += fatal
    dup = duplicates(con, [i for i, _ in items]) if con is not None else {}
    left_out = set()
    for r in rows:
        d = dup.get(r["id"])
        if d:
            r["dup"] = d
            if d["match"] == "exact" or r["id"] in skip:
                left_out.add(r["id"])
                r["skipped"] = True
    if left_out:
        items = [(i, sec) for i, sec in items if i["id"] not in left_out]
        if not items and not errors:
            errors.append("every item is already in the item bank or ticked 'skip' — nothing new to import")
    pack_media = []
    if pack.get("media"):
        try:
            for m in (pack["media"] if isinstance(pack["media"], list) else [pack["media"]])[:12]:
                c, p = media.clean_one(dict(m, src=files.get(media.file_name(m.get("file")), m.get("src"))) if isinstance(m, dict) and m.get("type") == "image" else m)
                pack_media.append(c)
                warnings += [f"notes figure: {x}" for x in p]
        except media.MediaError as e:
            errors.append(f'"media" (figures for the notes): {e}')
    for it, sec in items:
        for x in sections:
            if x["key"] == sec:
                x["ids"].append(it["id"])
    if sections and any(not x["ids"] for x in sections):
        empty = [x["key"] for x in sections if not x["ids"]]
        emptied = [k for k in empty if any(r["section"] == k and r.get("skipped") for r in rows)]
        if emptied and len(emptied) == len(empty) and len(empty) < len(sections):
            warnings.append("these sections only had items already in the bank and are left out: " + ", ".join(emptied))
            sections = [x for x in sections if x["ids"]]
        else:
            errors.append("every section needs at least one item: " + ", ".join(empty))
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
            "note": _bi(pack.get("note"), 200), "minutes": minutes, "notes": notes, "notesMedia": pack_media, "sections": sections, "items": its,
            "forward": pack.get("navigation") == "forward" or (pack.get("navigation") != "free" and kind == "toefl-r")}
    by = {}
    for r in rows:
        if not r.get("skipped"):
            by[r["type"] or r["kind"]] = by.get(r["type"] or r["kind"], 0) + 1
    report = {"ok": not errors, "errors": errors[:40], "warnings": warnings[:20], "hash": h, "kind": kind, "exam": pack.get("exam"), "title": title, "minutes": minutes,
              "counts": {"items": len(its), "questions": qsets.questions(its, kind), "byType": by, "withProblems": sum(1 for r in rows if r["problems"] and not r.get("skipped")),
                         "dupExact": sum(1 for r in rows if (r.get("dup") or {}).get("match") == "exact"),
                         "dupNear": sum(1 for r in rows if (r.get("dup") or {}).get("match") == "near"),
                         "skipped": sum(1 for r in rows if r.get("skipped")),
                         "needFiles": sorted({f for r in rows if not r.get("skipped") for f in r["needsFiles"] if f})},
              "sections": [{k: x[k] for k in ("key", "title", "titleTh", "minutes", "route")} | {"count": len(x["ids"])} for x in sections],
              "rows": rows, "hasNotes": bool(notes), "forward": plan["forward"], "notesMedia": pack_media,
              "preview": [exams._public_item(i, True) for i in _preview_pick(its)]}
    return (plan if not errors else None), report


def run(con, me, pack, dry=True, rights=False, files=None, skip=None):
    """Check (dry run) or import a pack. Importing twice adds nothing the second time."""
    plan, rep = check(pack, rights, con, files, skip)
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
        if plan["notesMedia"]:
            s["notesMedia"] = plan["notesMedia"]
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


def attach(con, me, s, files):
    """Pictures attached after an import: items of the set still waiting for a picture get it (a new version of a
    not-yet-approved item; approved items are never touched)."""
    done = 0
    pairs = []
    for iid, ver in s["items"]:
        it = exams.get_item(con, iid)
        if it and it["status"] != "approved" and any(m.get("type") == "image" and not m.get("src") and m.get("file") in files for m in it.get("media") or []):
            raw = dict(it, media=[dict(m, src=files[m["file"]]) if m.get("type") == "image" and not m.get("src") and m.get("file") in files else m for m in it["media"]])
            new, _ = exams.clean_item(raw, it)
            exams.save_item(con, new, me["id"])
            done += 1
            pairs.append([iid, new["version"]])
        else:
            pairs.append([iid, it["version"] if it else ver])
    if done:
        s["items"] = pairs
        qsets.put(con, s)
    return {"attached": done}


def missing_files(con, s):
    out = set()
    for iid, _ in s.get("items") or []:
        it = exams.get_item(con, iid)
        for m in (it or {}).get("media") or []:
            if m.get("type") == "image" and not m.get("src") and m.get("file"):
                out.add(m["file"])
    return sorted(out)


def _preview_pick(its):
    """The first three items, plus the first item with each kind of media so the teacher sees every picture and chart."""
    out, seen = list(its[:3]), set()
    for it in its:
        for m in it.get("media") or []:
            if m["type"] not in seen:
                seen.add(m["type"])
                if it not in out:
                    out.append(it)
    return out[:8]


# ---------------------------------------------------------------- duplicates
_PUNCT = re.compile(r"\s+")


def dup_text(it):
    k = it.get("kind")
    if k in exams.CHOICE_KINDS:
        parts = [it.get("stem")] + list(it.get("choices") or []) + list(it.get("accept") or [])
    elif k == "toefl-r":
        parts = [it.get("text")] + [x for q in it.get("questions") or [] for x in [q.get("text")] + list(q.get("choices") or [])]
    elif k == "ielts-r":
        parts = list(it.get("paragraphs") or [])
    else:
        parts = [it.get("prompt")]
    return " ".join(str(p or "") for p in parts)


def normalise(text):
    t = unicodedata.normalize("NFKC", str(text or "")).lower()
    t = "".join(" " if unicodedata.category(c)[0] in "PS" else c for c in t)
    return _PUNCT.sub(" ", t).strip()


NEAR = 0.8


def duplicates(con, new_items, bank=None):
    """{new item id: {"match": "exact" | "near", "where": "bank" | "pack", "with": id, "label", "score"}}.
    Exact = same normalised stem + choices; near = token Jaccard ≥ 0.8 (prefix-filtered, fast for ~10k items)."""
    ids = {i["id"] for i in new_items}
    bank = [b for b in (bank if bank is not None else exams.items(con)) if b["id"] not in ids]
    docs = []                                             # (id, label, where, norm, tokens)
    for b in bank:
        n = normalise(dup_text(b))
        if n:
            docs.append((b["id"], (b.get("stem") or b.get("title") or b.get("prompt") or b.get("text") or "")[:90], "bank", n, frozenset(n.split())))
    df = {}
    for d in docs:
        for t in d[4]:
            df[t] = df.get(t, 0) + 1
    order = lambda toks: sorted(toks, key=lambda t: (df.get(t, 0), t))   # noqa: E731  (rarest first)
    exact, index = {}, {}

    def add(pos, d):
        exact.setdefault(d[3], pos)
        toks = order(d[4])
        for t in toks[:len(toks) - math.ceil(NEAR * len(toks)) + 1]:
            index.setdefault(t, []).append(pos)

    for pos, d in enumerate(docs):
        add(pos, d)
    out = {}
    for it in new_items:
        n = normalise(dup_text(it))
        if not n:
            continue
        toks = frozenset(n.split())
        if n in exact:
            d = docs[exact[n]]
            out[it["id"]] = {"match": "exact", "where": d[2], "with": d[0], "label": d[1], "score": 1.0}
        else:
            best, bpos = 0.0, None
            ordered = order(toks)
            seen = set()
            for t in ordered[:len(ordered) - math.ceil(NEAR * len(ordered)) + 1]:
                for pos in index.get(t, ()):
                    if pos in seen:
                        continue
                    seen.add(pos)
                    other = docs[pos][4]
                    if not (NEAR * len(toks) <= len(other) <= len(toks) / NEAR):
                        continue
                    j = len(toks & other) / len(toks | other)
                    if j > best:
                        best, bpos = j, pos
            if bpos is not None and best >= NEAR:
                d = docs[bpos]
                out[it["id"]] = {"match": "near", "where": d[2], "with": d[0], "label": d[1], "score": round(best, 2)}
        pos = len(docs)                                    # later items of the same pack are compared with this one too
        docs.append((it["id"], (it.get("stem") or it.get("title") or it.get("text") or "")[:90], "pack", n, toks))
        add(pos, docs[-1])
    return out


def new_token():
    return secrets.token_urlsafe(18)
