#!/usr/bin/env bash
# Refresh the HR War Room data, commit and push to GitHub Pages.  PAPER ONLY.
# Needs GITHUB_TOKEN in the environment (never written to disk or to the remote URL).
set -euo pipefail
cd "$(dirname "$0")"
python3 build_data.py
# public-safety check before anything leaves the box
if grep -rEn '/(workspace|home)/|sand-subagent|"pid"|ghp_|github_pat_' docs events.json README.md >/dev/null; then
  echo "Refusing to publish: sensitive-looking string found in public files." >&2; exit 2
fi
git add -A
if git diff --cached --quiet; then echo "No changes to publish."; else
  git commit -q -m "Refresh War Room data $(TZ=America/New_York date '+%Y-%m-%d %H:%M ET')"; fi
: "${GITHUB_TOKEN:?GITHUB_TOKEN not set}"
AUTH=$(printf 'x-access-token:%s' "$GITHUB_TOKEN" | base64 -w0)
git -c http.extraHeader="Authorization: Basic $AUTH" push -q origin main
echo "Pushed. Live (after the Pages build, ~1 min): https://ytubegit24.github.io/hr-war-room/"
