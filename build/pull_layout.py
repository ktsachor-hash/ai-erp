"""Saves the canvas layout arranged in the n8n editor (node positions, sticky sizes) to build/layout.json,
so the next build keeps it.

    python build/pull_layout.py <folder of exported workflows>

Export on the server:  sudo docker exec -u node n8n n8n export:workflow --all --separate --output=/tmp/exp/
Only the AI-ERP workflows (ids aierpWF...) are read. Everything else (parameters, texts) stays in build_workflows.py.
"""
import json
import sys
from pathlib import Path

LAYOUT = Path(__file__).resolve().parent / "layout.json"


def layout_of(wf):
    out = {}
    for n in wf["nodes"]:
        entry = {"position": n["position"]}
        if n["type"] == "n8n-nodes-base.stickyNote":
            entry.update(width=n["parameters"].get("width"), height=n["parameters"].get("height"))
        out[n["name"]] = entry
    return out


if __name__ == "__main__":
    layout = {}
    for path in sorted(Path(sys.argv[1]).glob("*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        wf = data[0] if isinstance(data, list) else data
        if str(wf.get("id", "")).startswith("aierpWF"):
            layout[wf["id"]] = layout_of(wf)
    LAYOUT.write_text(json.dumps(layout, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"נשמר סידור של {len(layout)} תהליכים ב-{LAYOUT.name}")
