#!/usr/bin/env python3
"""100x ledger helper for Muse.

Maintains verify/ledger.tsv in a project. Each row is one property:
id, kind, property, covers, covers_hash, command, level, red, status,
checked_at, note.

A row only counts as "holds" when it is green, its covered code has not
changed since sync, and it has a red file (a recorded FAIL run on a
planted defect). This mirrors the upstream 100x ledger, without the CLI.

Commands:
  init                          create verify/ledger.tsv and verify/red/
  add ID --kind K --property P --covers a.py,b.py --command CMD --level L
  waive PATH --why REASON       record a waiver row for code with no property
  run [ID]                      run each row's command, update status
  mark-red ID --file verify/red/ID.txt
                                record the planted-defect run (must contain FAIL)
  sync ID --note TEXT           move covers_hash forward (needs a green run)
  amend ID --property P --evidence TEXT
  retire ID --why REASON
  status                        print holds/stale/broken/unproven/unchecked
  cover PATH                    which row or waiver covers PATH, or NO RULE
  gaps                          changed/known files with no rule (from cover list)
"""
import argparse, csv, hashlib, os, subprocess, sys, datetime

COLS = ["id","kind","property","covers","covers_hash","command","level",
        "red","status","checked_at","note"]

def ledger_path(root):
    return os.path.join(root, "verify", "ledger.tsv")

def load(root):
    p = ledger_path(root)
    if not os.path.exists(p):
        return []
    with open(p, newline="", encoding="utf-8") as f:
        return [dict(r) for r in csv.DictReader(f, delimiter="\t")]

def save(root, rows):
    p = ledger_path(root)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=COLS, delimiter="\t")
        w.writeheader()
        for r in rows:
            w.writerow({c: r.get(c, "") for c in COLS})
    hist = os.path.join(root, "verify", "history.tsv")
    with open(hist, "a", encoding="utf-8") as f:
        f.write(f"{now()}\tledger updated\t{len(rows)} rows\n")

def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")

def hash_covers(root, covers):
    h = hashlib.sha256()
    for rel in [c.strip() for c in covers.split(",") if c.strip()]:
        full = os.path.join(root, rel)
        if os.path.isdir(full):
            files = []
            for dp, _, fns in os.walk(full):
                for fn in sorted(fns):
                    files.append(os.path.join(dp, fn))
            for fp in sorted(files):
                h.update(os.path.relpath(fp, root).encode()); h.update(b"\0")
                with open(fp, "rb") as fh: h.update(fh.read()); h.update(b"\0")
        elif os.path.exists(full):
            h.update(rel.encode()); h.update(b"\0")
            with open(full, "rb") as fh: h.update(fh.read()); h.update(b"\0")
        else:
            h.update(f"MISSING:{rel}".encode()); h.update(b"\0")
    return h.hexdigest()[:16]

def row_state(root, r):
    if r["kind"] == "waiver":
        return "waived"
    if r["status"] == "retired":
        return "retired"
    if not r["status"] or r["status"] == "unchecked":
        return "unchecked"
    if r["covers_hash"] and r["covers_hash"] != hash_covers(root, r["covers"]):
        return "stale"
    if r["status"] == "broken":
        return "broken"
    if r["status"] == "holds" and not r["red"]:
        return "unproven"
    return r["status"]

def cmd_init(a):
    os.makedirs(os.path.join(a.root, "verify", "red"), exist_ok=True)
    if not os.path.exists(ledger_path(a.root)):
        save(a.root, [])
    print(f"ledger ready at {ledger_path(a.root)}")

def cmd_add(a):
    rows = load(a.root)
    if any(r["id"] == a.id for r in rows):
        sys.exit(f"duplicate id: {a.id}")
    rows.append({"id": a.id, "kind": a.kind, "property": a.property,
                 "covers": a.covers, "covers_hash": "", "command": a.command,
                 "level": a.level, "red": "", "status": "unchecked",
                 "checked_at": "", "note": ""})
    save(a.root, rows); print(f"added {a.id} (unchecked)")

def cmd_waive(a):
    rows = load(a.root)
    wid = "waive:" + a.path.replace("/", "-")
    rows.append({"id": wid, "kind": "waiver", "property": a.why,
                 "covers": a.path, "covers_hash": "", "command": "",
                 "level": "", "red": "", "status": "waived",
                 "checked_at": now(), "note": ""})
    save(a.root, rows); print(f"waived {a.path}: {a.why}")

def cmd_run(a):
    rows = load(a.root); rc = 0
    for r in rows:
        if r["kind"] == "waiver" or r["status"] == "retired": continue
        if a.id and r["id"] != a.id: continue
        if not r["command"]:
            print(f"skip {r['id']}: no command"); continue
        print(f"$ {r['command']}")
        res = subprocess.run(r["command"], shell=True, cwd=a.root,
                             capture_output=True, text=True)
        sys.stdout.write(res.stdout[-2000:]); sys.stderr.write(res.stderr[-1000:])
        r["checked_at"] = now()
        if res.returncode == 0:
            r["status"] = "holds" if r["red"] else "unproven"
            if not r["covers_hash"]:
                r["covers_hash"] = hash_covers(a.root, r["covers"])
        else:
            r["status"] = "broken"; rc = 1
        print(f"{r['id']}: {r['status']} (exit {res.returncode})")
    save(a.root, rows); return rc

def cmd_mark_red(a):
    full = os.path.join(a.root, a.file)
    if not os.path.exists(full) or "FAIL" not in open(full, encoding="utf-8", errors="ignore").read():
        sys.exit("red file must exist and contain a FAIL line naming the planted defect")
    rows = load(a.root)
    for r in rows:
        if r["id"] == a.id: r["red"] = a.file
    save(a.root, rows); print(f"red recorded for {a.id}")

def cmd_sync(a):
    rows = load(a.root)
    for r in rows:
        if r["id"] == a.id:
            if r["status"] not in ("holds", "unproven"):
                sys.exit(f"cannot sync {a.id}: status is {r['status']}, run the check first")
            r["covers_hash"] = hash_covers(a.root, r["covers"]); r["note"] = a.note
            print(f"synced {a.id}: {a.note}")
    save(a.root, rows)

def cmd_amend(a):
    rows = load(a.root)
    for r in rows:
        if r["id"] == a.id:
            with open(os.path.join(a.root, "verify", "history.tsv"), "a", encoding="utf-8") as f:
                f.write(f"{now()}\tamend\t{a.id}\told: {r['property']}\tevidence: {a.evidence}\n")
            r["property"] = a.property; r["status"] = "unchecked"
    save(a.root, rows); print(f"amended {a.id} (now unchecked)")

def cmd_retire(a):
    rows = load(a.root)
    for r in rows:
        if r["id"] == a.id: r["status"] = "retired"; r["note"] = a.why
    save(a.root, rows); print(f"retired {a.id}: {a.why}")

def cmd_status(a):
    rows = load(a.root); bad = 0
    if not rows: print("ledger is empty"); return 1
    for r in rows:
        s = row_state(a.root, r)
        if s not in ("holds", "waived", "retired"): bad = 1
        print(f"{s:10} {r['id']}  [{r['level'] or r['kind']}] {r['property']}")
    print("ALL HOLD" if not bad else "NOT FINISHED: some rows do not hold")
    return bad

def covers_match(r, path):
    return any(path == c.strip() or path.startswith(c.strip().rstrip("/") + "/")
               for c in r["covers"].split(",") if c.strip())

def cmd_cover(a):
    for r in load(a.root):
        if covers_match(r, a.path):
            print(f"{r['id']} ({r['kind']})"); return 0
    print("NO RULE"); return 1

def main():
    p = argparse.ArgumentParser(description="100x ledger helper (Muse adaptation)")
    p.add_argument("--root", default=".", help="project root (default: current dir)")
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("init")
    x = sub.add_parser("add"); x.add_argument("id"); x.add_argument("--kind", required=True)
    x.add_argument("--property", required=True); x.add_argument("--covers", required=True)
    x.add_argument("--command", required=True); x.add_argument("--level", required=True,
                   choices=["exhaustive", "bounded", "sampled"])
    x = sub.add_parser("waive"); x.add_argument("path"); x.add_argument("--why", required=True)
    x = sub.add_parser("run"); x.add_argument("id", nargs="?")
    x = sub.add_parser("mark-red"); x.add_argument("id"); x.add_argument("--file", required=True)
    x = sub.add_parser("sync"); x.add_argument("id"); x.add_argument("--note", required=True)
    x = sub.add_parser("amend"); x.add_argument("id"); x.add_argument("--property", required=True); x.add_argument("--evidence", required=True)
    x = sub.add_parser("retire"); x.add_argument("id"); x.add_argument("--why", required=True)
    sub.add_parser("status")
    x = sub.add_parser("cover"); x.add_argument("path")
    a = p.parse_args()
    fn = {"init": cmd_init, "add": cmd_add, "waive": cmd_waive, "run": cmd_run,
          "mark-red": cmd_mark_red, "sync": cmd_sync, "amend": cmd_amend,
          "retire": cmd_retire, "status": cmd_status, "cover": cmd_cover}[a.cmd]
    sys.exit(fn(a) or 0)

if __name__ == "__main__":
    main()
