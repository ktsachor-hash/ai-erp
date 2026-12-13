"""Compares a workflow exported from n8n with its file in workflows/, and prints what changed, in Hebrew.

    python build/diff_live.py <export.json> workflows/WF9.json
    python build/diff_live.py --self-test

Export on the server:  sudo docker exec -u node n8n n8n export:workflow --id=aierpWF900000001 --output=/tmp/wf.json
(also works with the copy, aierpCP..., and with Download from the n8n editor.)

Compared: node parameters, type, version, credentials (by name) and retry/error settings, the connections,
and the workflow settings. Ignored: positions on the canvas and internal ids. Real values from build/local.json
are turned back into their placeholders, and the copy's markers ([עותק], aierpCP, -copy) are removed.
Exit code: 0 = no changes, 1 = changes.
"""
import difflib
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
NODE_KEYS = ("type", "typeVersion", "parameters", "credentials", "disabled", "retryOnFail", "maxTries",
             "waitBetweenTries", "onError", "alwaysOutputData", "executeOnce")
EMPTY = (None, "", {}, [])


def load(path):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    return data[0] if isinstance(data, list) else data  # export:workflow writes a list


def normalize(wf):
    """Real values back to placeholders; a test copy back to the original's ids and paths."""
    text = json.dumps(wf, ensure_ascii=False)
    local_file = HERE / "local.json"
    if local_file.exists():
        for placeholder, value in json.loads(local_file.read_text(encoding="utf-8")).items():
            if value:
                text = text.replace(json.dumps(value)[1:-1], placeholder)
    if str(wf.get("id", "")).startswith("aierpCP"):
        text = text.replace("aierpCP", "aierpWF")
    wf = json.loads(text)
    if wf.get("name", "").startswith("[עותק] "):
        wf["name"] = wf["name"][len("[עותק] "):]
        for n in wf.get("nodes", []):
            path = n.get("parameters", {}).get("path")
            if n.get("type") == "n8n-nodes-base.webhook" and isinstance(path, str) and path.endswith("-copy"):
                n["parameters"]["path"] = path[:-len("-copy")]
    return wf


def node_view(n):
    view = {k: n[k] for k in NODE_KEYS if k in n}
    if "credentials" in view:  # the credential's id is internal: compare type and name
        view["credentials"] = {t: (c or {}).get("name") for t, c in view["credentials"].items()}
    return view


def flatten(value, path=""):
    """{'a': {'b': [1]}} -> {'a.b[0]': 1}. A list of objects with unique names is keyed by name."""
    if isinstance(value, dict) and value:
        out = {}
        for k, v in value.items():
            out.update(flatten(v, f"{path}.{k}" if path else k))
        return out
    if isinstance(value, list) and value:
        names = [x.get("name") if isinstance(x, dict) else None for x in value]
        keyed = all(isinstance(x, str) for x in names) and len(set(names)) == len(names)
        out = {}
        for i, v in enumerate(value):
            out.update(flatten(v, f"{path}[{names[i] if keyed else i}]"))
        return out
    return {path: value}


def edges(connections):
    out = set()
    for source, kinds in (connections or {}).items():
        for kind, outputs in kinds.items():
            for index, targets in enumerate(outputs or []):
                for t in targets or []:
                    out.add((source, kind, index, t.get("node"), t.get("index", 0)))
    return out


def show(value):
    return json.dumps(value, ensure_ascii=False) if not isinstance(value, str) else value


def describe(field, old, new):
    lines = [f"    שדה: {field}"]
    if isinstance(old, str) and isinstance(new, str) and ("\n" in old + new or max(len(old), len(new)) > 120):
        for line in list(difflib.unified_diff(old.splitlines(), new.splitlines(), lineterm="", n=0))[2:]:
            if not line.startswith("@@"):
                lines.append(("      לפני: " if line[0] == "-" else "      אחרי: ") + line[1:])
    else:
        lines.append("      לפני: " + ("(אין)" if old is None else show(old)))
        lines.append("      אחרי: " + ("(אין)" if new is None else show(new)))
    return lines


def compare(live, repo):
    """The differences, as lines of Hebrew text. Empty = no changes. 'לפני' = the repo, 'אחרי' = n8n."""
    live, repo = normalize(live), normalize(repo)
    out = []
    if live.get("name") != repo.get("name"):
        out += ["• שם ה-workflow"] + describe("name", repo.get("name"), live.get("name"))[1:]
    old_nodes = {n["name"]: n for n in repo.get("nodes", [])}
    new_nodes = {n["name"]: n for n in live.get("nodes", [])}
    for name in old_nodes.keys() - new_nodes.keys():
        out.append(f"• צומת נמחק: \"{name}\" ({old_nodes[name]['type']})")
    for name in new_nodes.keys() - old_nodes.keys():
        out.append(f"• צומת חדש: \"{name}\" ({new_nodes[name]['type']})")
    for name in [n for n in old_nodes if n in new_nodes]:
        a, b = flatten(node_view(old_nodes[name])), flatten(node_view(new_nodes[name]))
        changed = [k for k in dict.fromkeys(list(a) + list(b))
                   if a.get(k) != b.get(k) and not (a.get(k) in EMPTY and b.get(k) in EMPTY)]
        if changed:
            out.append(f"• צומת \"{name}\"")
            for k in changed:
                out += describe(k.removeprefix("parameters."), a.get(k), b.get(k))
    old_edges, new_edges = edges(repo.get("connections")), edges(live.get("connections"))
    for label, items in (("חיבור נמחק", old_edges - new_edges), ("חיבור חדש", new_edges - old_edges)):
        for source, kind, index, target, _ in sorted(items):
            port = f" (יציאה {index})" if index else ""
            kind = "" if kind == "main" else f" [{kind}]"
            out.append(f"• {label}: מ-\"{source}\"{port} אל \"{target}\"{kind}")
    a, b = flatten(repo.get("settings") or {}), flatten(live.get("settings") or {})
    for k in dict.fromkeys(list(a) + list(b)):
        if a.get(k) != b.get(k):
            out += ["• הגדרות ה-workflow"] + describe(k, a.get(k), b.get(k))
    return out


def self_test():
    """Each file against itself: no changes. One small change: found. The test copy: no changes."""
    sys.path.insert(0, str(HERE))
    from build_workflows import as_copy
    files = sorted((HERE.parent / "workflows").glob("*.json"))
    for f in files:
        wf = load(f)
        assert compare(wf, load(f)) == [], f"{f.name}: a file against itself should have no changes"
        assert compare(as_copy(wf), wf) == [], f"{f.name}: the test copy should compare as no changes"
    wf = load(HERE.parent / "workflows" / "WF9.json")
    changed = json.loads(json.dumps(wf))
    changed["nodes"][0]["position"] = [999, 999]  # canvas only: ignored
    assert compare(changed, wf) == [], "moving a node should not count"
    changed["nodes"][0]["parameters"]["updates"] = ["message", "edited_message"]
    assert any("updates" in line for line in compare(changed, wf)), "a changed parameter should be found"
    print(f"אין שינויים ({len(files)} קבצים מול עצמם ומול העותק). שינוי בפרמטר זוהה, הזזה על הקנבס לא נספרה.")


if __name__ == "__main__":
    if sys.argv[1:] == ["--self-test"]:
        self_test()
        sys.exit(0)
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(2)
    lines = compare(load(sys.argv[1]), load(sys.argv[2]))
    print(f"השוואה: {sys.argv[1]} (n8n) מול {sys.argv[2]} (הריפו)")
    print("\n".join(lines) if lines else "אין שינויים")
    sys.exit(1 if lines else 0)
