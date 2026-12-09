"""Runs on the server. Runs a copy of a workflow with its trigger replaced, and prints what each node produced.
usage: test.py WF.json [airtable filter formula for the replaced Airtable trigger]"""
import json
import sys

from call import run_workflow

wf = json.load(open(sys.argv[1], encoding="utf-8"))
trigger = next(n for n in wf["nodes"] if n["type"].endswith(("airtableTrigger", "scheduleTrigger")))
start = {"id": "start", "name": "Start", "type": "n8n-nodes-base.manualTrigger", "typeVersion": 1,
         "position": [-300, 0], "parameters": {}}
if trigger["type"].endswith("airtableTrigger"):
    p = trigger["parameters"]
    trigger.update(type="n8n-nodes-base.airtable", typeVersion=2.1,
                   parameters={"operation": "search", "base": p["baseId"], "table": p["tableId"],
                               "filterByFormula": sys.argv[2], "options": {}})
    wf["connections"]["Start"] = {"main": [[{"node": trigger["name"], "type": "main", "index": 0}]]}
    wf["nodes"].append(start)
else:
    wf["nodes"] = [n for n in wf["nodes"] if n is not trigger]
    wf["connections"]["Start"] = wf["connections"].pop(trigger["name"])
    wf["nodes"].append(start)
wf.update(id="tmpTestRun000001", name="tmp - test run (safe to delete)")
wf["settings"].pop("errorWorkflow", None)
wf["tags"] = []

result = run_workflow(wf)
for name, runs in result["runData"].items():
    for r in runs:
        print(f"== {name}: {r.get('executionStatus')}")
        if r.get("error"):
            print("   ERROR", json.dumps({k: r["error"].get(k) for k in ("message", "description")}, ensure_ascii=False)[:700])
        for out_index, items in enumerate(r.get("data", {}).get("main", [])):
            for item in items or []:
                shown = {k: v for k, v in item["json"].items() if k != "html"}
                print(f"   [{out_index}]", json.dumps(shown, ensure_ascii=False)[:350])
if result.get("error"):
    print("WORKFLOW ERROR", result["error"].get("message"))
