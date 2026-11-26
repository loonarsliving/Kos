#!/usr/bin/env bash
# Loonars Security: open, update or close the GitHub issue that acts as the alarm.
#
# One open issue per (kind, project). GitHub emails the repo owner on every
# new issue and comment, so this doubles as the notification channel.
#
# Usage: scripts/alert.sh open  <kind> <project-key> <body-file>
#        scripts/alert.sh close <kind> <project-key>
# kind:  backup | health
# Env:   GH_TOKEN, GITHUB_REPOSITORY, GITHUB_SERVER_URL, GITHUB_RUN_ID
set -euo pipefail

mode="${1:?open|close}"; kind="${2:?kind}"; key="${3:?project key}"; body_file="${4:-}"
label="loonars-security"
title="[${kind}] ${key}"
run_url="${GITHUB_SERVER_URL:-https://github.com}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID:-0}"

gh label create "$label" --color B60205 --description "Alarm otomatis Loonars Security" --force >/dev/null 2>&1 || true

existing=$(gh issue list --label "$label" --state open --search "\"$title\" in:title" \
             --json number,title --jq ".[] | select(.title == \"$title\") | .number" | head -n1)

if [ "$mode" = "open" ]; then
  body="$(cat "${body_file:-/dev/null}" 2>/dev/null || true)"
  [ -n "$body" ] || body="Job gagal tanpa laporan. Lihat log."
  msg=$(printf '%s\n\n---\nRun: %s' "$body" "$run_url")
  if [ -n "$existing" ]; then
    gh issue comment "$existing" --body "$msg"
    echo "Komentar ditambahkan ke issue #$existing"
  else
    gh issue create --title "$title" --label "$label" --body "$msg"
  fi
elif [ "$mode" = "close" ]; then
  if [ -n "$existing" ]; then
    gh issue close "$existing" --comment "✅ Sudah pulih pada $(date -u '+%Y-%m-%d %H:%M UTC'). Run: $run_url"
    echo "Issue #$existing ditutup"
  fi
fi
