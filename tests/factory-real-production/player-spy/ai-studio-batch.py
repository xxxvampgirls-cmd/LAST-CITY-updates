"""Bounded offline runner for the existing LAST CITY Studio batch. Python 3.10+, Node 22+."""
import argparse
import importlib.util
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
import zipfile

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
        if set(task) - {"priority", "locks", "needs", "retries"} != keys:
            raise ValueError("unknown task parameter")


    scheduling(q["tasks"])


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
        names += (" sakura-crossing-kit sakura-recipes western-precinct-garden integrated-nature village-precinct"
                  " village-courtyard-premium-mosaic nature-edge-band village-courtyard-premium-paint")
    for name in names.split():
        yield LAB / (name + ".mjs")


def validate_mesh(raw, doc, size, row):
    import math
    if len(raw) > 3*1024*1024 or len(doc["meshes"]) != 1:
        raise ValueError("mobile asset budget")
    def view(index):
        v = doc["bufferViews"][index]
        offset = v.get("byteOffset", 0) + size + 28
        data = raw[offset:offset+v["byteLength"]]
        if len(data) != v["byteLength"]:
            raise ValueError("short view")
        return data
    prim = doc["meshes"][0]["primitives"][0]
    def values(index, fmt):
        a = doc["accessors"][index]
        data = view(a["bufferView"])
        if len(data) != struct.calcsize(fmt)*a["count"]:
            raise ValueError("accessor length")
        return list(struct.iter_unpack(fmt, data))
    p = values(prim["attributes"]["POSITION"], "<fff")
    n = values(prim["attributes"]["NORMAL"], "<fff")
    uv = values(prim["attributes"]["TEXCOORD_0"], "<ff")
    idx = values(prim["indices"], "<H")
    if (not len(p) == len(n) == len(uv) or len(idx) != 3*row["triangles"]
            or not all(math.isfinite(x) for pt in p for x in pt)
            or not all(abs(math.hypot(*pt)-1)<.001 for pt in n)
            or not all(math.isfinite(x) for pt in uv for x in pt)
            or any(i >= len(p) for i, in idx)):
        raise ValueError("bad mesh")
    for i in range(0, len(idx), 3):
        a, b, c = (p[idx[j][0]] for j in range(i,i+3))
        x,y,z = (b[k]-a[k] for k in range(3))
        u,v,w = (c[k]-a[k] for k in range(3))
        if math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)<1e-7:
            raise ValueError("degenerate face")
    png = view(doc["images"][0]["bufferView"])
    if png[:8] != b"\x89PNG\r\n\x1a\n" or struct.unpack_from(">II",png,16) not in ((64,64),(512,512)):
        raise ValueError("atlas")
    offset = 8
    while offset < len(png):
        length = struct.unpack_from(">I",png,offset)[0]
        end = offset + 8 + length
        if zipfile.crc32(png[offset+4:end]) != struct.unpack_from(">I",png,end)[0]:
            raise ValueError("atlas crc")
        offset = end + 4
    if png[-8:-4] != b"IEND":
        raise ValueError("missing IEND")


def verify(folder, role):
    result = load(folder / "result.json")
    if result["role"] != role or len(result["rows"]) != (8 if role == "ENGINE" else 3):
        raise ValueError("wrong result set")
    seen = set()
    rows = list(result["rows"])
    if role == "WORLD":
        for row in result["rows"]:
            if len(row["levels"]) != 2:
                raise ValueError("missing LOD")
            rows.extend(row["levels"])
    for row in rows:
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
        if role != "ENGINE":
            validate_mesh(raw, doc, size, row)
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
    identity = digest(encode({r: j.get("key", "blocked") for r, j in data["jobs"].items()}))[:16]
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
    if len(ev["frames"]) % 2 or ev.get("scope") not in ("art","performance"):
        raise ValueError("expected ordered before/after pairs and scope")
    frames = frame_module()
    used = set()
    for f in ev["frames"]:
        name = f["name"]
        if name in used or not re.fullmatch(r"[A-Za-z0-9_.-]+\.(png|jpg)", name):
            raise ValueError("invalid/duplicate frame")
        used.add(name)
        image = (evidence.parent / name).read_bytes()
        if digest(image) != f["sha256"] or not image.startswith((b"\x89PNG\r\n\x1a\n", b"\xff\xd8\xff")):
            raise ValueError("unverified frame")
        lines.append(f"- {name} · {f['checkpoint']} · {f['sha256']}")
    data["pairs"] = []
    for before, after in zip(ev["frames"][::2],ev["frames"][1::2]):
        if after["commit"]!=ev["commit"] or not re.fullmatch("[a-f0-9]{40}",before["commit"]):
            raise ValueError("candidate commit mismatch")
        pair=frames.compare(evidence.parent,before,after,ev["scope"]=="performance")
        data["pairs"].append(pair)
        lines.append(f"- {before['name']} → {after['name']} · {pair}")
    inbox = evidence.parent / "ART_REVIEW_INBOX.md"
    if not inbox.is_file():
        raise ValueError("supply current ART_REVIEW_INBOX.md beside evidence")
    if ticket in inbox.read_text("utf-8-sig"):
        data["art"] = "ALREADY_QUEUED"
        return
    atomic(draft, ("\n".join(lines)+"\n").encode())
    data["art"] = "DRAFT_FOR_DOT"


def frame_module():
    spec = importlib.util.spec_from_file_location("studio_frames", ROOT/"scripts/studio_frames.py")
    frames = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(frames)
    return frames


def asset_cycle(root, data, node, heroes):
    """Optional offline acceptance using real local rigs and this batch's WORLD outputs."""
    start = time.perf_counter()
    for hero in heroes:
        if not hero.is_file():
            raise ValueError("missing Ronin GLB")
    render = ROOT / LAB / "sakura-architecture-render.mjs"
    motion = ROOT / "scripts/ronin-motion-check.mjs"
    hash_file = lambda path: digest(path.read_bytes())
    hero_hashes = [hash_file(h) for h in heroes]
    key = digest(encode([data["jobs"]["WORLD"]["key"], hero_hashes, hash_file(render),
                         hash_file(motion), hash_file(ROOT/"scripts/studio_frames.py")]))
    home = root / "cache" / "acceptance" / key
    home.mkdir(parents=True, exist_ok=True)
    with lock(home / 'worker.lock'):
        receipt = home / 'receipt.json'
        if receipt.exists():
            try:
                prior = load(receipt)
                out = home / prior["attempt"]
                if (prior["key"]==key and prior["status"]=="SAMPLED_PASS"
                        and len(prior["files"])==7 and all(hash_file(out/k)==v for k,v in prior["files"].items())):
                    data["acceptance"] = dict(prior, cached=True, seconds=round(time.perf_counter()-start,5))
                    return
            except (ValueError,OSError,KeyError,TypeError):
                pass
        attempt = uuid.uuid4().hex
        folder = home / attempt
        folder.mkdir()
        job = data["jobs"]["WORLD"]
        inputs = root / 'cache' / 'WORLD' / job['key'] / job['attempt']
        for name in job["artifacts"]:
            if name=='result.json' or name.startswith("crossing-"):
                shutil.copyfile(inputs/'out'/name, folder/name)
        r = dict(attempt=attempt,key=key,status="running",cached=False)
        atomic(receipt,r)
        with (folder/"worker.log").open("wb") as log:
            motion_run = subprocess.run([node,str(motion),*map(str,heroes)], stdout=subprocess.PIPE,
                                        stderr=log,timeout=120,cwd=folder)
            atomic(folder/"motion.json", motion_run.stdout)
            if motion_run.returncode or [x["sha256"] for x in load(folder/"motion.json")]!=hero_hashes:
                raise ValueError("Ronin HOLD: "+str(folder))
            subprocess.run([node,str(render),str(inputs/'src/arena'),str(folder),"-",str(heroes[0]),"--crossings"],
                           check=True, timeout=180, stdout=log,stderr=log,cwd=folder)
        frames = frame_module()
        pairs=[]
        for i in range(3):
            a,b=[frames.png((folder/f"bridge-{i}-L{j}.png").read_bytes()) for j in (0,1)]
            if a[0]!=b[0]:
                raise ValueError("LOD resolution")
            pairs.append(frames.metrics(a[1],b[1]))
        files = {p.name:hash_file(p) for p in [folder/"motion.json",*sorted(folder.glob("*.png"))]}
        if len(files)!=7 or hero_hashes!=[hash_file(h) for h in heroes]:
            raise ValueError("invalid or changed inputs")
        r.update(files=files, pairs=pairs, status="SAMPLED_PASS", seconds=round(time.perf_counter()-start,5))
        atomic(receipt,r)
        data["acceptance"]=r


def scheduling(tasks):
    by_role = {t["role"]: t for t in tasks}
    remaining = set(by_role)
    for task in tasks:
        for key in ("needs", "locks"):
            names = task.get(key, [])
            if (not isinstance(names, list) or len(names) != len(set(names))
                    or any(not re.fullmatch(r"[A-Za-z0-9_-]{1,48}", n) for n in names)):
                raise ValueError(key)
        for key, maximum in (("priority", 100), ("retries", 2)):
            value = task.get(key, 0)
            if type(value) is not int or not 0 <= value <= maximum:
                raise ValueError(key)
        if len({s.lower() for s in task.get("locks",[])})!=len(task.get("locks",[])):
            raise ValueError("duplicate lock")
        if not set(task.get("needs", [])) <= remaining:
            raise ValueError("missing prerequisite")
    while remaining:
        ready = {r for r in remaining if not remaining.intersection(by_role[r].get("needs", []))}
        if not ready:
            raise ValueError("cyclic dependencies")
        remaining -= ready


def dispatch(data, manifest, root, node, version, timeout):
    jobs = data["jobs"]
    waiting = sorted(data["batch"]["tasks"], key=lambda t: -t.get("priority", 0))
    running, busy = {}, set()
    slots = min(data["slots"], os.cpu_count() or 1)
    data["order"] = []

    def launch(task, deps):
        role = task["role"]
        payload = {k: v for k, v in task.items() if k not in ("priority", "needs", "locks", "retries")}
        payload["prerequisites"] = deps
        try:
            with contextlib.ExitStack() as stack:
                for name in sorted(task.get("locks", [])):
                    stack.enter_context(lock(root / ("resource-" + name.lower() + ".lock")))
                result = execute(payload, root / "cache", node, version, timeout)
        except OSError as err:
            result = dict(role=role, status="blocked", reason=str(err), seconds=0)
        return result

    attempts, retry_at = {}, {}
    with futures.ThreadPoolExecutor(max_workers=slots) as pool:
        while waiting or running:
            for task in waiting[:]:
                if len(running) >= slots:
                    break
                role = task["role"]
                needs = task.get("needs", [])
                locks = {n.lower() for n in task.get("locks", [])}
                if STOP.is_set() or any(jobs[d]["status"] in ("blocked","rejected") for d in needs):
                    waiting.remove(task)
                    retry_at.pop(role, None)
                    jobs[role] = dict(status="blocked", reason="cancelled or failed prerequisite", seconds=0)
                    continue
                if retry_at.get(role, 0) > time.monotonic() or busy & locks or any(jobs[d]["status"] != "validated" for d in needs):
                    continue
                deps = {d: jobs[d]["key"] for d in needs}
                waiting.remove(task)
                busy.update(locks)
                data["order"].append(role)
                jobs[role] = dict(status="running")
                running[pool.submit(launch, task, deps)] = (task, locks)
                retry_at.pop(role, None)
            atomic(manifest, data)
            # A delayed retry consumes neither a slot nor a resource.
            delay = None
            if retry_at and len(running) < slots:
                delay = max(0, min(retry_at.values()) - time.monotonic())
                if not running and delay:
                    STOP.wait(delay)
            if running:
                for future in futures.wait(running, timeout=delay or None, return_when=futures.FIRST_COMPLETED).done:
                    task, resources = running.pop(future)
                    role = task["role"]
                    result = future.result()
                    attempts[role] = result["tries"] = attempts.get(role, 0) + 1
                    if (result["status"] == "blocked" and not STOP.is_set()
                            and attempts[role] <= task.get("retries", 0)):
                        retry_at[role] = time.monotonic() + .25 * attempts[role]
                        result["status"] = "retrying"
                        waiting.append(task)
                        waiting.sort(key=lambda t: -t.get("priority", 0))
                    jobs[role] = result
                    busy.difference_update(resources)
                    atomic(manifest, data)


def integrate(root, data):
    """Offline integration: recheck receipts and build a portable, atomic candidate archive."""
    sources, paths = {}, []
    for role, job in sorted(data["jobs"].items()):
        out = root / 'cache' / role / job['key'] / job['attempt'] / 'out'
        for name, sha in job["artifacts"].items():
            key = role + "/" + name
            paths.append((out/name, key, sha))
            sources[key] = sha
    stamp = digest(encode(sources))
    dest = root / "packages"
    dest.mkdir(exist_ok=True)
    package = dest / (stamp + ".zip")
    with lock(dest / (stamp + ".lock")):
        if not package.exists() or not check_package(package, sources):
            temp = dest / (uuid.uuid4().hex + ".tmp")
            try:
                with zipfile.ZipFile(temp, "x", zipfile.ZIP_STORED) as z:
                    for file, name, sha in paths:
                        content = file.read_bytes()
                        if digest(content) != sha:
                            raise ValueError("artifact changed after validation")
                        z.writestr(zipfile.ZipInfo(name), content)
                    z.writestr(zipfile.ZipInfo("sha256.json"), encode(sources))
                if not check_package(temp, sources):
                    raise ValueError("failed package verification")
                os.replace(temp, package)
            finally:
                temp.unlink(missing_ok=True)
    data["package"] = dict(file="../packages/"+package.name, sha256=digest(package.read_bytes()),
                           bytes=package.stat().st_size)


def check_package(path, sources):
    try:
        with zipfile.ZipFile(path) as z:
            return (len(z.namelist()) == len(sources)+1 and z.read("sha256.json") == encode(sources)
                    and all(digest(z.read(k)) == sha for k, sha in sources.items()))
    except (OSError, KeyError, zipfile.BadZipFile):
        return False


def run(args):
    start = time.perf_counter()
    batch = load(args.queue)
    validate(batch)
    root = args.state.resolve()
    if root.is_relative_to(ROOT) and not root.is_relative_to(ROOT / ".studio-cache"):
        raise ValueError("choose a dedicated directory outside the checkout, or .studio-cache")
    root.mkdir(exist_ok=True, parents=True)
    node = shutil.which("node")
    if sys.version_info < (3,10):
        raise RuntimeError("Python 3.10+ required")
    if not node:
        raise RuntimeError("BLOCKED_NO_EXECUTOR: node")
    version = subprocess.check_output([node, "--version"], text=True).strip()
    if int(version[1:].split(".")[0]) < 22:
        raise RuntimeError("Node 22+ required")
    if args.preflight:
        if shutil.disk_usage(root).free < 128*1024**2:
            raise RuntimeError("disk reserve")
        missing = sorted({str(p) for t in batch["tasks"] for p in files(t["role"]) if not (ROOT / p).is_file()})
        if missing:
            raise RuntimeError("missing inputs: " + ", ".join(missing))
        with lock(root / "preflight.lock"):
            subprocess.run([node, "--check", str(ROOT / WORKER)], check=True, timeout=15)
            print(json.dumps(dict(node=version, python=sys.version.split()[0], cpu=os.cpu_count(),
                                  free=shutil.disk_usage(root).free, roles=[t["role"] for t in batch["tasks"]])))
        return 0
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
        dispatch(data, manifest, root, node, version, args.timeout)
        ok = all(r["status"] == "validated" for r in states.values())
        complete = ok and set(states) == set(ROLES)
        data.update(status="DOT_REVIEW" if complete else "HOLD", wall=round(time.perf_counter()-start, 5))
        stage = time.perf_counter()
        if complete:
            try:
                integrate(root, data)
                if args.ronin:
                    asset_cycle(root, data, node, [p.resolve() for p in args.ronin])
            except (OSError, ValueError, subprocess.SubprocessError, KeyError, struct.error, zipfile.zlib.error) as error:
                data.update(status="HOLD", integration_error=str(error))
                atomic(manifest, data)
                raise
        data["integration_seconds"] = round(time.perf_counter()-stage, 5)
        lines = [f"## {batch['id']} · {data['status']}", f"Source {batch['source']}",
                 "Dot · TASK_QUEUE.md / AI_STUDIO_COORDINATION.md · Sakura offline"]
        if complete:
            lines.append("Verified offline package: " + data["package"]["file"])
        if "acceptance" in data:
            a = data["acceptance"]
            lines.append(f"Offline LOD pairs and motion samples: ../cache/acceptance/{a['key']}/{a['attempt']}/")
        for role, r in states.items():
            location = f"../cache/{role}/{r['key']}/{r['attempt']}/out/" if 'attempt' in r else ""
            lines.append(f"- {role} {r['status']} {location} {r.get('reason','')}")
        lines.append("GPT / ART_REVIEW_INBOX.md: HOLD. Dot must select assets and capture matched native frames."
                     " QA samples are independent, not approval of this batch. No release.")
        try:
            handoff(work, data, args.evidence)
        except (ValueError, KeyError, TypeError, OSError, struct.error, zipfile.zlib.error) as error:
            data.update(status="HOLD", evidence_error=str(error))
            atomic(manifest, data)
            raise
        if data.get("art") in {"ALREADY_QUEUED","DRAFT_FOR_DOT"}:
            lines[-1] = "GPT / ART_REVIEW_INBOX.md: " + data["art"] + ". No release."
        data["wall"] = round(time.perf_counter()-start, 5)
        atomic(manifest, data)
        atomic(work / "DOT.md", ("\n".join(lines)+"\n").encode())
        print(json.dumps(dict(status=data["status"], wall=data["wall"], jobs={
            k: [r["status"], r.get("cached"), r["seconds"], r.get("reason")] for k,r in states.items()})))
        return 0 if ok else 1


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--queue", type=Path, default=Path(__file__).with_name("ai-studio-batch.json"))
    parser.add_argument("--ronin", action="append", type=Path, help="optional local Ronin GLB for motion audit and six offline LOD views")
    parser.add_argument("--preflight", action="store_true")
    parser.add_argument("--state", type=Path, required=True)
    parser.add_argument("--jobs", choices=range(1,5), type=int, default=4)
    parser.add_argument("--evidence", type=Path, help="Dot selection JSON beside verified frames and inbox copy")
    parser.add_argument("--timeout", type=int, default=180)
    for sig in (signal.SIGINT, signal.SIGTERM):
        signal.signal(sig, lambda *_: STOP.set())
    try:
        sys.exit(run(parser.parse_args()))
    except (OSError, RuntimeError, ValueError, KeyError, TypeError, struct.error, zipfile.zlib.error, subprocess.SubprocessError) as exc:
        print(f"HOLD: {exc}", file=sys.stderr)
        sys.exit(2)
