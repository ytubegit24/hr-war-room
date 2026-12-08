# HR War Room

An animated, static view of HR (the lead bot running Calvin's **paper-trading** research pipeline) and the helpers it
hired. The helpers orbit HR; their real findings and Calvin's decisions play out as speech bubbles, a threaded log and a
decision timeline with verdict badges. A second tab shows trading status, with **crypto and gold in separate sections**.

**Paper trading only. Not financial advice.** No live orders, no exchange keys.

## Honesty rules
* Every bubble paraphrases a real record and shows its source (a file name or an owner chat message id).
* Owner (Calvin) lines come from HR's chat log with him; times are ET.
* Where records disagree or are unsure, the bubble says so ("Record unsure").
* Backtest curves are research results, not forward trading.

## Layout
* `docs/` - the site (plain HTML/CSS/JS, no build). GitHub Pages serves this folder.
* `events.json` - hand-curated, source-cited decision timeline and cast.
* `build_data.py` - merges `events.json` with live status from the pipeline's read-only `dashboard_data.py`,
  scrubs PIDs/paths, writes `docs/data/site_data.{json,js}`. Needs `HR_PIPELINE_DIR` (env or a gitignored `local.env`).
* `publish.sh` - runs `build_data.py`, checks for sensitive strings, commits and pushes.
