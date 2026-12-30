"""Bounded offline runner for the existing LAST CITY Studio batch. Python 3.10+, Node 22+."""
import argparse
import concurrent.futures as futures
import contextlib
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import signal
import struct
import subprocess
import sys
import threading
import time
import uuid

ROOT = Path(__file__).resolve().parents[1]
LAB = Path("tests/engine2-near-art")
WORKER = Path("scripts/ai-studio-worker.mjs")
ROLES = ("WORLD", "ARCHITECT", "ENGINE", "QA")
STOP = threading.Event()


def encode(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, indent=2).encode()


def atomic(path, body):
    tmp = path.with_name("." + uuid.uuid4().hex)
    with tmp.open("xb") as f:
        f.write(body if isinstance(body, bytes) else encode(body))
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp, path)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def load(path):
    return json.loads(path.read_text("utf-8-sig"))


@contextlib.contextmanager
def lock(path):
    # The OS releases the lease even on forced termination.
    with path.open("a+b") as f:
        if os.name == "nt":
            import msvcrt
            f.seek(0)
            msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1)
        else:
            import fcntl
            fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        yield


def validate(q):
    if set(q) != {"id", "source", "tasks"} or not re.fullmatch(r"[A-Za-z0-9_-]{1,64}", q["id"]):
        raise ValueError("batch id/schema")
    if not re.fullmatch("[a-f0-9]{40}", q["source"]) or not 1 <= len(q["tasks"]) <= 4:
        raise ValueError("source/tasks")
    seen = set()
    for task in q["tasks"]:
        role = task["role"]
        if role not in ROLES or role in seen:
            raise ValueError("duplicate/unknown role")
        seen.add(role)
        keys = {"role"}
        if role != "ENGINE":
            keys.add("seeds")
            seeds = task["seeds"]
            if not isinstance(seeds, list) or len(seeds) != 3 or len(set(seeds)) != 3 or not all(
                    type(s) is int and 0 <= s < 2**31 for s in seeds):
                raise ValueError("three distinct seeds required")
        if role == "WORLD":
            keys.add("budget")
            if type(task["budget"]) is not int or not 1 <= task["budget"] <= 6500:
                raise ValueError("budget")
        if set(task) != keys:
            raise ValueError("unknown task parameter")


def files(role):
    yield WORKER
    if role == "ENGINE":
        yield Path("scripts/sakura-pigments.cjs")
        for name in "Buildings/Temple1 Ruins/Temple1_Ruin Walls/Gate Walls/StoneWall Props/Lantern Paths/StoneBridge Stone/Crag1 Stone/Peak1".split():
            yield Path("arena/assets/world") / (name + ".glb")
        return
    for name in "classic-terrain.mjs classic-river.js classic-battleground.mjs classic-premium-terrain.mjs".split():
        yield Path("arena") / name
    names = "sakura-architecture sakura-architecture-build sakura-architecture.test sakura-review-glb"
    if role == "WORLD":
        names += (" sakura-recipes western-precinct-garden integrated-nature village-precinct"
                  " village-courtyard-premium-mosaic nature-edge-band village-courtyard-premium-paint")
    for name in names.split():
        yield LAB / (name + ".mjs")


def verify(folder, role):
    result = load(folder / "result.json")
    if result["role"] != role or len(result["rows"]) != (8 if role == "ENGINE" else 3):
        raise ValueError("wrong result set")
    seen = set()
    for row in result["rows"]:
        if role == "QA":
            if row["negativeCases"] != 3 or row["normals"] <= 0:
                raise ValueError("missing QA checks")
            continue
        name = row["file"]
        if not re.fullmatch(r"(models/)?[a-zA-Z0-9_-]+\.glb", name) or name in seen:
            raise ValueError("invalid artifact path")
        seen.add(name)
        raw = (folder / name).read_bytes()
        if raw[:4] != b"glTF" or struct.unpack_from("<II", raw, 4) != (2, len(raw)):
            raise ValueError("GLB header")
        size = struct.unpack_from("<I", raw, 12)[0]
        doc = json.loads(raw[20:20+size])
        if not doc["meshes"] or doc["buffers"][0]["byteLength"] + 28 + size != len(raw):
            raise ValueError("GLB bounds")
        if role == "ENGINE" and digest(raw) != row["result"]:
            raise ValueError("engine receipt")
    return {p.relative_to(folder).as_posix(): digest(p.read_bytes())
            for p in sorted(folder.rglob("*")) if p.is_file() and p.name != "worker.log"}


def execute(task, cache, node, version, timeout):
    role = task["role"]
    start = time.perf_counter()
    key = None
    job = None
    record = dict(role=role, status="blocked", exit=None)
    try:
        inputs = {path: (ROOT / path).read_bytes() for path in files(role)}
        hashes = {p.as_posix(): digest(v) for p, v in inputs.items()}
        key = digest(encode([task, hashes, version, sys.platform, digest(Path(__file__).read_bytes())]))
        home = cache / role / key
        home.mkdir(parents=True, exist_ok=True)
        record.update(key=key, inputs=hashes)
        with lock(home / "worker.lock"):
            receipt = home / "receipt.json"
            if receipt.exists():
                try:
                    old = load(receipt)
                    if (old["status"] == "validated" and old["key"] == key and old["exit"] == 0
                            and re.fullmatch("[a-f0-9]{32}", old["attempt"])
                            and verify(home / old["attempt"] / "out", role) == old["artifacts"]):
                        return dict(old, cached=True, seconds=round(time.perf_counter()-start, 5))
                except (KeyError, TypeError, OSError, ValueError, struct.error):
                    pass
            if STOP.is_set():
                raise InterruptedError("cancelled before start")
            attempt = uuid.uuid4().hex
            job = home / attempt
            out = job / "out"
            out.mkdir(parents=True)
            source = job / "src"
            for path, data in inputs.items():
                dest = source / path
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(data)
            atomic(out / "task.json", task)
            record.update(attempt=attempt, status="running", cached=False)
            atomic(receipt, record)
            env = {k: v for k, v in os.environ.items() if k not in ("NODE_OPTIONS", "NODE_PATH", "LC_REVIEW_DIR")}
            with (out / "worker.log").open("wb") as log:
                command = [node, "--max-old-space-size=384", str(source / WORKER), str(source), role]
                child = subprocess.Popen(command, cwd=out, env=env, stdin=subprocess.PIPE, stdout=log, stderr=subprocess.STDOUT)
                record["pid"] = child.pid
                record["started_ns"] = time.time_ns()
                try:
                    atomic(receipt, record)
                    while child.poll() is None:
                        if STOP.is_set() or time.perf_counter()-start > timeout:
                            raise InterruptedError("interrupted" if STOP.is_set() else "time limit")
                        try:
                            child.wait(timeout=.05)
                        except subprocess.TimeoutExpired:
                            pass
                finally:
                    if child.poll() is None:
                        child.kill()
                    record["exit"] = child.wait()
                    child.stdin.close()
                    record["finished_ns"] = time.time_ns()
            if record["exit"]:
                raise ValueError("worker failed; see worker.log")
            record["artifacts"] = verify(out, role)
            record["status"] = "validated"
            record["seconds"] = round(time.perf_counter()-start, 5)
            atomic(receipt, record)
            return record
    except Exception as error:
        record.update(status="rejected" if isinstance(error, ValueError) else "blocked",
                      reason=str(error), seconds=round(time.perf_counter()-start, 5))
        if job and job.exists():
            atomic(job / "failure.json", record)
            with contextlib.suppress(OSError), lock(home / "worker.lock"):
                if receipt.exists() and load(receipt).get("attempt") == record["attempt"]:
                    atomic(receipt, record)
        return record


def handoff(work, data, evidence):
    """Stage append-only fragments for the existing Dot workflow; never edit the repo."""
    batch = data["batch"]
    identity = digest(encode({r: j["key"] for r, j in data["jobs"].items()}))[:16]
    ticket = f"{batch['id']}-{identity}"
    draft = work / "ART_REVIEW_INBOX.md"
    atomic(draft, b"HOLD: no complete batch and selected frames yet. Do not append.\n")
    if data["status"] != "DOT_REVIEW":
        atomic(work / "TASK_QUEUE.md", b"HOLD: incomplete output; see manifest.json\n")
        return
    queue = (f"- [ ] Dot / {ticket} / Sakura #222 · inspect WORLD and ARCHITECT GLBs, "
             "choose one native capture, check ENGINE tradeoff and QA. No runtime changes. "
             f"Source {batch['source']}. See DOT.md and manifest.json.\n")
    atomic(work / "TASK_QUEUE.md", queue.encode())
    data["ticket"] = ticket
    data["art"] = "HOLD"
    if not evidence:
        return
    ev = load(evidence)
    if ev["ticket"] != ticket or not re.fullmatch("[a-f0-9]{40}", ev["commit"]):
        raise ValueError("evidence belongs to a different candidate")
    if not ev.get("selected") or not ev.get("frames"):
        raise ValueError("missing selection or frames")
    for role, name in ev["selected"].items():
        if role not in ("WORLD", "ARCHITECT") or not name.endswith(".glb"):
            raise ValueError("selection")
        if name not in data["jobs"][role]["artifacts"]:
            raise ValueError("unknown asset")
    lines = [f"## ART-{ticket} · GPT review · Sakura Garden", f"{ev['version']} · {ev['commit']}",
             f"Selected: {ev['selected']}", f"Performance: {ev['performance']}",
             f"Limitations: {ev['limits']}", f"Prior review: {ev['prior']}"]
    used = set()
    for f in ev["frames"]:
        name = f["name"]
        if name in used or not re.fullmatch(r"[A-Za-z0-9_.-]+\.(png|jpg)", name):
            raise ValueError("invalid/duplicate frame")
        used.add(name)
        image = (evidence.parent / name).read_bytes()
        if digest(image) != f["sha256"] or not image.startswith((b"\x89PNG\r\n\x1a\n", b"\xff\xd8\xff")):
            raise ValueError("unverified frame")
        lines.append(f"- {name} · {f['camera']} · {f['sha256']}")
    inbox = evidence.parent / "ART_REVIEW_INBOX.md"
    if not inbox.is_file():
        raise ValueError("supply current ART_REVIEW_INBOX.md beside evidence")
    if ticket in inbox.read_text("utf-8-sig"):
        data["art"] = "ALREADY_QUEUED"
        return
    atomic(draft, ("\n".join(lines)+"\n").encode())
    data["art"] = "DRAFT_FOR_DOT"


def run(args):
    start = time.perf_counter()
    batch = load(args.queue)
    validate(batch)
    root = args.state.resolve()
    if root.is_relative_to(ROOT) and not root.is_relative_to(ROOT / ".studio-cache"):
        raise ValueError("choose a dedicated directory outside the checkout, or .studio-cache")
    root.mkdir(exist_ok=True, parents=True)
    node = shutil.which("node")
    if not node:
        raise RuntimeError("BLOCKED_NO_EXECUTOR: node")
    version = subprocess.check_output([node, "--version"], text=True).strip()
    if int(version[1:].split(".")[0]) < 22:
        raise RuntimeError("Node 22+ required")
    work = root / batch["id"]
    work.mkdir(exist_ok=True)
    with lock(work / "batch.lock"):
        if shutil.disk_usage(root).free < 128*1024**2:
            raise RuntimeError("disk reserve")
        states = {t["role"]: dict(status="queued") for t in batch["tasks"]}
        data = dict(batch=batch, node=version, jobs=states, status="running", slots=args.jobs)
        manifest = work / "manifest.json"
        atomic(manifest, data)
        for name in ("DOT.md", "TASK_QUEUE.md", "ART_REVIEW_INBOX.md"):
            atomic(work / name, b"INCOMPLETE - see manifest.json\n")
        with futures.ThreadPoolExecutor(max_workers=min(args.jobs, os.cpu_count() or 1)) as pool:
            pending = {pool.submit(execute, t, root / "cache", node, version, args.timeout): t["role"]
                       for t in batch["tasks"]}
            for future in futures.as_completed(pending):
                role = pending[future]
                states[role] = future.result()
                atomic(manifest, data)
        ok = all(r["status"] == "validated" for r in states.values())
        complete = ok and set(states) == set(ROLES)
        data.update(status="DOT_REVIEW" if complete else "HOLD", wall=round(time.perf_counter()-start, 5))
        lines = [f"## {batch['id']} · {data['status']}", f"Source {batch['source']}",
                 "Dot · TASK_QUEUE.md / AI_STUDIO_COORDINATION.md · Sakura offline"]
        for role, r in states.items():
            location = f"../cache/{role}/{r['key']}/{r['attempt']}/out/" if 'attempt' in r else ""
            lines.append(f"- {role} {r['status']} {location} {r.get('reason','')}")
        lines.append("GPT / ART_REVIEW_INBOX.md: HOLD. Dot must select assets and capture matched native frames."
                     " QA samples are independent, not approval of this batch. No release.")
        try:
            handoff(work, data, args.evidence)
        except (ValueError, KeyError, TypeError, OSError) as error:
            data.update(status="HOLD", evidence_error=str(error))
            atomic(manifest, data)
            raise
        if data.get("art") in {"ALREADY_QUEUED","DRAFT_FOR_DOT"}:
            lines[-1] = "GPT / ART_REVIEW_INBOX.md: " + data["art"] + ". No release."
        atomic(manifest, data)
        atomic(work / "DOT.md", ("\n".join(lines)+"\n").encode())
        print(json.dumps(dict(status=data["status"], wall=data["wall"], jobs={
            k: [r["status"], r.get("cached"), r["seconds"], r.get("reason")] for k,r in states.items()})))
        return 0 if ok else 1


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--queue", type=Path, default=Path(__file__).with_name("ai-studio-batch.json"))
    parser.add_argument("--state", type=Path, required=True)
    parser.add_argument("--jobs", choices=range(1,5), type=int, default=4)
    parser.add_argument("--evidence", type=Path, help="Dot selection JSON beside verified frames and inbox copy")
    parser.add_argument("--timeout", type=int, default=180)
    for sig in (signal.SIGINT, signal.SIGTERM):
        signal.signal(sig, lambda *_: STOP.set())
    try:
        sys.exit(run(parser.parse_args()))
    except (OSError, RuntimeError, ValueError, KeyError, TypeError) as exc:
        print(f"HOLD: {exc}", file=sys.stderr)
        sys.exit(2)
