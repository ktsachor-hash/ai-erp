"""Runs on the server. Calls an API through a temporary n8n workflow, so no secret leaves n8n.
usage: call.py airtable|drive|qdrant METHOD URL [body.json]"""
import json
import subprocess
import sys

CREDS = {
    "airtable": ("airtableTokenApi", "h3QVlLxXUACfZAwB", "Airtable Personal Access Token account"),
    "drive": ("googleDriveOAuth2Api", "rHFDFK7kS7fdOogG", "Google Drive account"),
    "qdrant": ("qdrantApi", "3fP78P5xTqwooc8A", "Qdrant account"),
    "openai": ("openAiApi", "z8GGdykW2vMiZYKd", "OpenAI account"),
}


def docker(*args):
    return subprocess.run(["sudo", "docker", *args], capture_output=True, text=True)


def run_workflow(wf):
    """Import a workflow and execute it once. Returns resultData."""
    open("/tmp/tmp-wf.json", "w", encoding="utf-8").write(json.dumps([wf]))
    docker("cp", "/tmp/tmp-wf.json", "n8n:/tmp/tmp-wf.json")
    imported = docker("exec", "-u", "node", "n8n", "n8n", "import:workflow", "--input=/tmp/tmp-wf.json")
    if "Successfully" not in imported.stdout:
        raise SystemExit(imported.stdout + imported.stderr)
    done = docker("exec", "-u", "node", "-e", "N8N_RUNNERS_BROKER_PORT=5690", "n8n",
                  "n8n", "execute", f"--id={wf['id']}", "--rawOutput")
    out = done.stdout
    if "{\n" not in out:
        raise SystemExit(out[-3000:] + done.stderr[-3000:])
    return json.JSONDecoder().raw_decode(out[out.index("{\n"):])[0]["data"]["resultData"]


def call(service, method, url, body=None):
    kind, cid, cname = CREDS[service]
    params = {"method": method, "url": url, "authentication": "predefinedCredentialType", "nodeCredentialType": kind,
              "options": {"response": {"response": {"neverError": True, "fullResponse": True}}}}
    if body is not None:
        params.update(sendBody=True, specifyBody="json", jsonBody=json.dumps(body, ensure_ascii=False))
    wf = {"id": "tmpAirtableChk01", "name": "tmp - helper (safe to delete)", "active": False, "settings": {},
          "nodes": [{"id": "a1", "name": "Start", "type": "n8n-nodes-base.manualTrigger", "typeVersion": 1,
                     "position": [0, 0], "parameters": {}},
                    {"id": "a2", "name": "Call", "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2,
                     "position": [220, 0], "parameters": params, "credentials": {kind: {"id": cid, "name": cname}}}],
          "connections": {"Start": {"main": [[{"node": "Call", "type": "main", "index": 0}]]}}}
    result = run_workflow(wf)
    run = result["runData"].get("Call", [{}])[0]
    if "data" not in run:
        raise SystemExit(json.dumps(run.get("error", result.get("error")), ensure_ascii=False)[:1500])
    response = run["data"]["main"][0][0]["json"]
    return response["statusCode"], response["body"]


if __name__ == "__main__":
    payload = json.load(open(sys.argv[4], encoding="utf-8")) if len(sys.argv) > 4 else None
    status, data = call(sys.argv[1], sys.argv[2], sys.argv[3], payload)
    print(status)
    print(json.dumps(data, ensure_ascii=False))
