import runpy, tempfile
from pathlib import Path
from unittest.mock import patch

dispatch = runpy.run_path(str(Path(__file__).with_name("ai-studio-batch.py")))["dispatch"]
with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    calls = []
    def worker(task, *args):
        role = task["role"]
        calls.append(role)
        return dict(status="validated", key=role)
    tasks = [dict(role="WORLD", locks=["renderer"], retries=1),
             dict(role="QA", needs=["WORLD"]), dict(role="ENGINE")]
    data = dict(batch=dict(tasks=tasks), jobs={t["role"]: dict(status="waiting") for t in tasks}, slots=1)
    lease = dispatch.__globals__["lock"](root / "resource-renderer.lock")
    lease.__enter__()
    def release(task, *args):
        if task["role"] == "ENGINE":
            lease.__exit__(None,None,None)
        return worker(task)
    with patch.dict(dispatch.__globals__, execute=release):
        dispatch(data,root/"manifest.json",root,None,None,5)
    assert calls == ["ENGINE","WORLD","QA"], (calls,data)
    assert data["jobs"]["WORLD"]["tries"] == 2
    print("PASS: shared renderer busy, independent work first, dependency after retry")
