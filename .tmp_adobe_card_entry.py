import json
import re
import sys
import time
import urllib.request
from pathlib import Path

import websocket


TARGET_ID = "926EB33D4FB1D4F9D141B7503DB6DF0B"
HISTORY = Path(
    "/Users/anicca/.claude/claude-code-token-saver-data/"
    "-Users-anicca-anicca-project/4f21f762-8018-4037-a71e-2806915499a5/compact.txt"
)


def luhn(number: str) -> bool:
    total = 0
    for index, char in enumerate(reversed(number)):
        digit = int(char)
        if index % 2:
            digit *= 2
            if digit > 9:
                digit -= 9
        total += digit
    return total % 10 == 0


card_number = re.sub(r"\D", "", sys.stdin.readline())
cvv = re.sub(r"\D", "", sys.stdin.readline())
history_text = HISTORY.read_text(errors="ignore")
number_pattern = re.compile(r"4624[\s-]*3702[\s-]*8935[\s-]*2838")
if not (13 <= len(card_number) <= 19 and luhn(card_number)):
    print(json.dumps({"preflight": False, "reason": "card-validation"}))
    raise SystemExit(2)
expiry_candidates = {
    (month, year[-2:])
    for month, year in re.findall(
        r"有効期限\s*MM\s*=\s*(0?[1-9]|1[0-2])\s*/\s*YYYY\s*=\s*(20\d{2})",
        history_text,
        re.IGNORECASE,
    )
}
if len(expiry_candidates) != 1:
    print(json.dumps({"preflight": False, "reason": "expiry-ambiguity"}))
    raise SystemExit(2)
full_record = re.findall(
    r"4624[\s-]*3702[\s-]*8935[\s-]*2838.{0,220}?"
    r"(0[1-9]|1[0-2])\s*/\s*(\d{2}|20\d{2}).{0,100}?(\d{3,4})",
    history_text,
    re.DOTALL,
)
if len(full_record) != 1 or full_record[0][2] != cvv:
    print(json.dumps({"preflight": False, "reason": "full-record-mismatch"}))
    raise SystemExit(2)
expiry_month, expiry_year = next(iter(expiry_candidates))
if (full_record[0][0], full_record[0][1][-2:]) != (expiry_month, expiry_year):
    print(json.dumps({"preflight": False, "reason": "expiry-crosscheck"}))
    raise SystemExit(2)
expiry = f"{expiry_month}/{expiry_year}"
if len(cvv) not in (3, 4):
    print(json.dumps({"preflight": False, "reason": "cvv-validation"}))
    raise SystemExit(2)

targets = json.load(urllib.request.urlopen("http://127.0.0.1:9223/json/list"))
target = next(item for item in targets if item["id"] == TARGET_ID)
ws = websocket.create_connection(target["webSocketDebuggerUrl"], suppress_origin=True)
request_id = 0


def call(method, params=None):
    global request_id
    request_id += 1
    ws.send(json.dumps({"id": request_id, "method": method, "params": params or {}}))
    while True:
        message = json.loads(ws.recv())
        if message.get("id") == request_id:
            return message


frame_tree = call("Page.getFrameTree")["result"]["frameTree"]


def walk(node):
    yield node["frame"]
    for child in node.get("childFrames", []):
        yield from walk(child)


tokenizer = next(
    frame
    for frame in walk(frame_tree)
    if "tokui-commerce.adobe.com/tokenizer-ui/tokenizer" in frame.get("url", "")
)
context_id = call(
    "Page.createIsolatedWorld",
    {"frameId": tokenizer["id"], "worldName": "adobe-card-entry"},
)["result"]["executionContextId"]


def enter(selector, value):
    call(
        "Runtime.evaluate",
        {
            "expression": f"(()=>{{const e=document.querySelector({json.dumps(selector)});e.focus();e.select();return true}})()",
            "contextId": context_id,
            "returnByValue": True,
        },
    )
    call("Input.dispatchKeyEvent", {"type": "keyDown", "key": "Backspace", "code": "Backspace"})
    call("Input.dispatchKeyEvent", {"type": "keyUp", "key": "Backspace", "code": "Backspace"})
    call("Input.insertText", {"text": value})


enter("#card-number", card_number)
enter("#expiry-date", expiry)
time.sleep(1)
metadata = call(
    "Runtime.evaluate",
    {
        "expression": "JSON.stringify({inputs:[...document.querySelectorAll('input')].map(e=>({id:e.id,type:e.type,aria:e.getAttribute('aria-label'),len:(e.value||'').replace(/\\D/g,'').length}))})",
        "contextId": context_id,
        "returnByValue": True,
    },
)["result"]["result"].get("value", "{}")
card_number = None
expiry = None
cvv_present = any(item["id"] in {"cvv", "cvc", "security-code"} for item in json.loads(metadata)["inputs"])
print(json.dumps({"preflight": True, "entry": json.loads(metadata), "cvv_field_present": cvv_present}))
if cvv_present:
    for selector in ("#cvv", "#cvc", "#security-code"):
        exists = call(
            "Runtime.evaluate",
            {
                "expression": f"!!document.querySelector({json.dumps(selector)})",
                "contextId": context_id,
                "returnByValue": True,
            },
        )["result"]["result"].get("value", False)
        if exists:
            enter(selector, cvv)
            break
cvv = None
ws.close()
