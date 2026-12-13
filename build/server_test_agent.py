"""Runs on the server. Runs a copy of a Telegram workflow once per question, as if the owner had sent it.
usage: test_agent.py WF.json "question" ..."""
import json
import sys

from call import run_workflow

for question in sys.argv[2:]:
    wf = json.load(open(sys.argv[1], encoding="utf-8"))
    trigger = next(n for n in wf["nodes"] if n["type"].endswith("telegramTrigger"))
    owner = next(int(n["parameters"]["chatId"]) for n in wf["nodes"]  # from a build/out/ file
                 if str(n["parameters"].get("chatId", "")).isdigit())
    for key in ("credentials", "webhookId"):
        trigger.pop(key, None)
    trigger.update(type="n8n-nodes-base.set", typeVersion=3.4, parameters={
        "mode": "raw", "options": {},
        "jsonOutput": json.dumps({"message": {"text": question, "chat": {"id": owner}}}, ensure_ascii=False)})
    for other in [n for n in wf["nodes"] if n["type"].endswith("executeWorkflowTrigger")]:  # WF9's app entry
        wf["nodes"].remove(other)
        wf["connections"].pop(other["name"], None)
    wf["nodes"].append({"id": "start", "name": "Start", "type": "n8n-nodes-base.manualTrigger", "typeVersion": 1,
                        "position": [-300, 0], "parameters": {}})
    wf["connections"]["Start"] = {"main": [[{"node": trigger["name"], "type": "main", "index": 0}]]}
    wf.update(id="tmpTestRun000001", name="tmp - test run (safe to delete)", tags=[])
    wf["settings"].pop("errorWorkflow", None)
    result = run_workflow(wf)
    print(f"\n######## {question}")
    for name, runs in result["runData"].items():
        for r in runs:
            line = f"== {name}: {r.get('executionStatus')}"
            if r.get("error"):
                line += "  ERROR " + str(r["error"].get("message"))[:300] + " | " + str(r["error"].get("description"))[:300]
            print(line)
            if name in ("סוכן שירות לקוחות", "סוכן המנהל"):  # WF5, WF9
                for items in r.get("data", {}).get("main", []):
                    for item in items or []:
                        print("  ", item["json"].get("output") or item["json"].get("text") or json.dumps(item["json"], ensure_ascii=False)[:400])
    if result.get("error"):
        print("WORKFLOW ERROR", result["error"].get("message"))
