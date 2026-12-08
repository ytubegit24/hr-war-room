#!/usr/bin/env python3
"""Regenerate the HR War Room site data (PAPER ONLY, READ-ONLY).

  python3 build_data.py            # writes docs/data/site_data.json and docs/data/site_data.js

Inputs (read only):
  events.json                                    hand-curated, source-cited decision timeline (edit this)
  trading-pipeline-v2/pipeline/dashboard_data.py run with --stdout (it never writes when given --stdout)
  trading-pipeline-v2/pipeline/research_*        fast-gold progress (logs / reports present or not)
It never starts, stops or signals a process. Public output is scrubbed: no PIDs, no box paths, no secrets.
Crypto and gold stay in separate sections; nothing here blends them.
"""
from __future__ import annotations

import glob, json, os, re, subprocess, sys, time
from datetime import datetime
from zoneinfo import ZoneInfo

HERE = os.path.dirname(os.path.abspath(__file__))
def _local_env() -> dict:
    """Machine-specific settings live in local.env (gitignored), never in the public repo."""
    env = {}
    path = os.path.join(HERE, "local.env")
    if os.path.exists(path):
        for line in open(path):
            if "=" in line and not line.lstrip().startswith("#"):
                k, v = line.strip().split("=", 1)
                env[k.strip()] = v.strip().strip('"')
    return env


PIPE = os.environ.get("HR_PIPELINE_DIR") or _local_env().get("HR_PIPELINE_DIR") or ""
if not PIPE or not os.path.isdir(PIPE):
    sys.exit("Set HR_PIPELINE_DIR (env or local.env) to the trading-pipeline-v2/pipeline folder.")
OUT_DIR = os.path.join(HERE, "docs", "data")
ET = ZoneInfo("America/New_York")

DROP_KEYS = {"pid", "loop_pid", "uptime_s", "generated_ms"}
SENSITIVE = [re.compile(r"/(workspace|home|cursor|root|tmp)/[^\s\"']*"),
             re.compile(r"sand-subagent-[0-9a-f-]+"),
             re.compile(r"(?i)(api[_-]?key|secret|token|password|private[_-]?key)\s*[:=]\s*\S+")]


def now_et() -> str:
    return datetime.now(ET).strftime("%Y-%m-%d %H:%M ET")


def scrub(x):
    if isinstance(x, dict):
        return {k: scrub(v) for k, v in x.items() if k not in DROP_KEYS}
    if isinstance(x, list):
        return [scrub(v) for v in x]
    if isinstance(x, str):
        for rx in SENSITIVE:
            x = rx.sub("[redacted]", x)
        return x
    return x


def dashboard_status() -> tuple[dict, str]:
    """Live trading status from the pipeline's own read-only exporter; fall back to its last JSON."""
    try:
        r = subprocess.run([sys.executable, "dashboard_data.py", "--stdout"], cwd=PIPE,
                           capture_output=True, text=True, timeout=120)
        if r.returncode == 0:
            return json.loads(r.stdout), "dashboard_data.py --stdout (fresh)"
        err = (r.stderr or "").strip().splitlines()[-1:] or ["?"]
        note = f"dashboard_data.py failed ({err[0][:120]}); using last dashboard_data.json"
    except Exception as e:  # noqa: BLE001
        note = f"dashboard_data.py error ({type(e).__name__}); using last dashboard_data.json"
    with open(os.path.join(PIPE, "dashboard", "dashboard_data.json")) as f:
        return json.load(f), note


def tail(path: str, n: int = 3) -> list[str]:
    try:
        with open(path, errors="replace") as f:
            return [l.rstrip() for l in f.readlines()[-n:] if l.strip()]
    except OSError:
        return []


def fast_gold_status() -> dict:
    out_dir = os.path.join(PIPE, "research_output_metal_fast")
    reports = sorted(os.path.basename(p) for p in glob.glob(os.path.join(out_dir, "report_*.json")))
    moves = [os.path.basename(p) for p in glob.glob(os.path.join(out_dir, "moves_vs_cost.*"))]
    logs = {os.path.basename(p): tail(p, 2) for p in sorted(glob.glob(os.path.join(out_dir, "*.log")))}
    trials = []
    tpath = os.path.join(PIPE, "research_state", "metal", "trials.csv")
    if os.path.exists(tpath):
        with open(tpath) as f:
            rows = [l.strip().split(",") for l in f.readlines()[1:] if l.strip()]
        trials = sorted({r[2] for r in rows if len(r) > 2})
    cfg_mtime = None
    cp = os.path.join(PIPE, "research_config_metal_fast.yaml")
    if os.path.exists(cp):
        cfg_mtime = datetime.fromtimestamp(os.path.getmtime(cp), ET).strftime("%Y-%m-%d %H:%M ET")
    coverage = {}
    mj = os.path.join(out_dir, "moves_vs_cost.json")
    if os.path.exists(mj):
        try:
            with open(mj) as f:
                m = json.load(f)
            tc, mc = m.get("tick_coverage", {}), m.get("minute_coverage", {})
            coverage = {"tick_hours_loaded": tc.get("loaded"), "tick_hours_expected": tc.get("expected_in_session"),
                        "minute_days_missing": mc.get("days_missing"), "minute_days_expected": mc.get("days_expected")}
        except (OSError, ValueError):
            coverage = {"note": "moves_vs_cost.json unreadable (probably being written)"}
    # Never present a draft as a finding: the researcher has not reported yet.
    state = "rule results on disk" if reports else "in progress"
    return {
        "rule": "xau_us_open_orb_1m",
        "state": state,
        "config_frozen": cfg_mtime,  # last-modified time of the config file,
        "reports": reports,
        "moves_study": moves,
        "download_logs": logs,
        "gold_rule_versions_in_trial_log": trials,
        "preregistration_doc_present": os.path.exists(os.path.join(PIPE, "README_METAL_FAST.md")),
        "moves_coverage": coverage,
        "note": ("No fast-gold rule results yet." + (" A first moves-vs-cost draft is on disk with partial data coverage;"
                 " not shown until the Fast-Gold Researcher reports." if moves else "")) if not reports else
                "Rule reports are on disk but not yet reviewed by HR.",
    }


def main() -> int:
    with open(os.path.join(HERE, "events.json")) as f:
        curated = json.load(f)
    status, status_note = dashboard_status()
    data = {
        "built": now_et(),
        "status_source": status_note,
        "paper_only": True,
        "cast": curated["cast"],
        "events": curated["events"],
        "status": {
            "generated": status.get("generated"),
            "crypto": status.get("crypto", {}),
            "gold": status.get("gold", {}),
            "feeds": status.get("feeds", {}),
        },
        "fast_gold": fast_gold_status(),
    }
    data = scrub(data)
    blob = json.dumps(data, indent=1, ensure_ascii=False)
    for rx in SENSITIVE[:2]:
        assert not rx.search(blob), "sensitive string survived scrub"
    os.makedirs(OUT_DIR, exist_ok=True)
    with open(os.path.join(OUT_DIR, "site_data.json"), "w") as f:
        f.write(blob)
    with open(os.path.join(OUT_DIR, "site_data.js"), "w") as f:
        f.write("window.SITE_DATA = " + json.dumps(data, ensure_ascii=False) + ";\n")
    c = data["status"]["crypto"].get("book", {})
    print(f"built {data['built']}: {len(data['events'])} events, crypto evaluations={c.get('evaluations')} "
          f"placed={c.get('placed')}, fast-gold={data['fast_gold']['state']} [{status_note}]")
    return 0


if __name__ == "__main__":
    sys.exit(main())
