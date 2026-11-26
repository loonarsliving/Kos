#!/usr/bin/env python3
"""Loonars Security: health and crash-risk check for one Supabase project.

Usage:
    python scripts/health_check.py --project kos --report report.md

Environment:
    SUPABASE_DB_URL        Postgres connection string (session pooler, port 5432).
    SUPABASE_ACCESS_TOKEN  Optional. Personal access token for the Supabase
                           Management API (project status, service health, advisors).

Exit code: 0 when nothing is critical, 1 when at least one CRIT finding
(or a WARN with --fail-on warn), 2 when the check itself could not run.
"""

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from checks import CHECKS, DEFAULT_THRESHOLDS  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
MGMT_API = "https://api.supabase.com/v1"
LEVEL_ORDER = {"CRIT": 0, "WARN": 1, "INFO": 2, "OK": 3}
ICON = {"CRIT": "🔴", "WARN": "🟡", "INFO": "🔵", "OK": "🟢"}


def load_project(key):
    config = json.loads((ROOT / "config" / "projects.json").read_text())
    for p in config["projects"]:
        if p["key"] == key:
            thresholds = {**DEFAULT_THRESHOLDS, **config.get("thresholds", {}), **p.get("thresholds", {})}
            return p, thresholds
    sys.exit(f"Project '{key}' tidak ada di config/projects.json")


# ---------------------------------------------------------------- database

def run_db_checks(db_url, thresholds):
    import psycopg
    from psycopg.rows import dict_row

    sections = []
    try:
        conn = psycopg.connect(db_url, connect_timeout=15, row_factory=dict_row, autocommit=True)
    except Exception as e:  # noqa: BLE001
        return [("Koneksi database", [("CRIT", f"Tidak bisa terhubung ke database: {_short(e)}")])]

    with conn:
        # Keep every check light: give up quickly instead of adding load to a
        # database that is already struggling, and never wait on locks.
        conn.execute("set statement_timeout = '5s'")
        conn.execute("set lock_timeout = '1s'")
        conn.execute("set default_transaction_read_only = on")
        conn.execute("set application_name = 'loonars-security-health-check'")
        sections.append(("Koneksi database", [("OK", "Database bisa dihubungi")]))

        for check in CHECKS:
            try:
                if check.get("requires"):
                    exists = conn.execute("select to_regclass(%s) is not null as ok",
                                          (check["requires"],)).fetchone()["ok"]
                    if not exists:
                        sections.append((check["title"], [("INFO", f"{check['requires']} tidak ada, dilewati")]))
                        continue
                started = time.monotonic()
                rows = conn.execute(check["sql"], thresholds).fetchall()
                findings = check["eval"](rows, thresholds)
                elapsed = time.monotonic() - started
                if elapsed > 3:
                    findings.append(("WARN", f"Query pengecekan ini butuh {elapsed:.1f} detik; database sedang berat"))
            except Exception as e:  # noqa: BLE001
                findings = [("WARN", f"Pengecekan gagal dijalankan: {_short(e)}")]
            sections.append((check["title"], findings))
    return sections


# ------------------------------------------------------- management API

def mgmt_get(path, token):
    req = urllib.request.Request(MGMT_API + path, headers={
        "Authorization": f"Bearer {token}",
        "Accept": "application/json",
        "User-Agent": "loonars-security-health-check",
    })
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode())


def run_api_checks(ref, token):
    sections = []

    # Project status: paused, restoring or unhealthy means the app is down.
    try:
        proj = mgmt_get(f"/projects/{ref}", token)
        status = proj.get("status")
        level = "OK" if status == "ACTIVE_HEALTHY" else "CRIT"
        sections.append(("Status project", [(level, f"Status project: {status}")]))
    except Exception as e:  # noqa: BLE001
        sections.append(("Status project", [("WARN", f"Management API tidak bisa dibaca: {_short(e)}")]))
        return sections

    # Per-service health.
    try:
        services = mgmt_get(f"/projects/{ref}/health?services=db,auth,rest,realtime,storage", token)
        findings = []
        for s in services:
            name, healthy = s.get("name"), s.get("healthy")
            if healthy:
                findings.append(("OK", f"Layanan {name}: sehat"))
            else:
                findings.append(("CRIT", f"Layanan {name}: TIDAK SEHAT ({s.get('status')}) {s.get('error') or ''}".strip()))
        sections.append(("Kesehatan layanan Supabase", findings))
    except Exception as e:  # noqa: BLE001
        sections.append(("Kesehatan layanan Supabase", [("WARN", f"Gagal membaca health: {_short(e)}")]))

    # Supabase advisors (security + performance linter).
    for kind, title in (("security", "Advisor keamanan"), ("performance", "Advisor performa")):
        try:
            data = mgmt_get(f"/projects/{ref}/advisors/{kind}", token)
            lints = data.get("lints", data if isinstance(data, list) else [])
            counts = {}
            for lint in lints:
                k = (lint.get("level", "INFO"), lint.get("title") or lint.get("name"), lint.get("remediation"))
                counts[k] = counts.get(k, 0) + 1
            findings = []
            for (level, name, link), n in sorted(counts.items(), key=lambda kv: (kv[0][0] != "ERROR", -kv[1])):
                mapped = "WARN" if level in ("ERROR", "WARN") else "INFO"
                findings.append((mapped, f"[{level}] {name}: {n} temuan" + (f" ([cara memperbaiki]({link}))" if link else "")))
            sections.append((title, findings or [("OK", "Tidak ada temuan")]))
        except Exception as e:  # noqa: BLE001
            sections.append((title, [("INFO", f"Advisor tidak bisa dibaca: {_short(e)}")]))
    return sections


# ---------------------------------------------------------- endpoints

def run_endpoint_checks(endpoints):
    findings = []
    for ep in endpoints:
        url, name = ep["url"], ep.get("name", ep["url"])
        max_ms = ep.get("max_ms", 5000)
        started = time.monotonic()
        try:
            req = urllib.request.Request(url, method=ep.get("method", "GET"),
                                         headers={"User-Agent": "loonars-security-health-check"})
            try:
                with urllib.request.urlopen(req, timeout=30) as resp:
                    code = resp.status
            except urllib.error.HTTPError as he:
                code = he.code
            ms = int((time.monotonic() - started) * 1000)
            if code >= 500:
                findings.append(("CRIT", f"{name}: HTTP {code} dalam {ms} ms"))
            elif ms > max_ms:
                findings.append(("WARN", f"{name}: lambat, {ms} ms (batas {max_ms} ms), HTTP {code}"))
            else:
                findings.append(("OK", f"{name}: HTTP {code} dalam {ms} ms"))
        except Exception as e:  # noqa: BLE001
            findings.append(("CRIT", f"{name}: tidak bisa dihubungi ({_short(e)})"))
    return [("Endpoint aplikasi", findings)] if findings else []


# -------------------------------------------------------------- report

def _short(e):
    return str(e).strip().splitlines()[0][:200] if str(e).strip() else type(e).__name__


def render(project, sections):
    all_findings = [f for _, fs in sections for f in fs]
    worst = min((LEVEL_ORDER[lv] for lv, _ in all_findings), default=3)
    worst_level = next(k for k, v in LEVEL_ORDER.items() if v == worst)
    counts = {lv: sum(1 for l, _ in all_findings if l == lv) for lv in LEVEL_ORDER}
    now = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")

    lines = [
        f"## {ICON[worst_level]} {project['name']} (`{project['ref']}`)",
        "",
        f"Dicek {now}. Kritis: **{counts['CRIT']}**, peringatan: **{counts['WARN']}**, "
        f"info: {counts['INFO']}, aman: {counts['OK']}.",
        "",
    ]
    problems = [(t, lv, m) for t, fs in sections for lv, m in fs if lv in ("CRIT", "WARN")]
    if problems:
        lines += ["### Perlu ditindaklanjuti", ""]
        for title, lv, msg in sorted(problems, key=lambda x: LEVEL_ORDER[x[1]]):
            lines.append(f"- {ICON[lv]} **{title}**: {msg}")
        lines.append("")
    lines += ["<details><summary>Semua hasil pengecekan</summary>", ""]
    for title, fs in sections:
        lines.append(f"**{title}**")
        for lv, msg in fs:
            lines.append(f"- {ICON[lv]} {msg}")
        lines.append("")
    lines += ["</details>", ""]
    return "\n".join(lines), counts


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True, help="key project di config/projects.json")
    ap.add_argument("--report", help="tulis laporan markdown ke file ini")
    ap.add_argument("--fail-on", choices=["crit", "warn"], default="crit")
    args = ap.parse_args()

    project, thresholds = load_project(args.project)
    db_url = os.environ.get("SUPABASE_DB_URL")
    token = os.environ.get("SUPABASE_ACCESS_TOKEN")

    sections = []
    if token:
        sections += run_api_checks(project["ref"], token)
    else:
        sections.append(("Status project", [("INFO", "SUPABASE_ACCESS_TOKEN belum diisi; status, health, dan advisor dilewati")]))
    if db_url:
        sections += run_db_checks(db_url, thresholds)
    else:
        sections.append(("Koneksi database", [("CRIT", f"Secret SUPABASE_DB_URL_{project['key'].upper()} belum diisi")]))
    sections += run_endpoint_checks(project.get("endpoints", []))

    report, counts = render(project, sections)
    print(report)
    if args.report:
        Path(args.report).write_text(report)
    if summary := os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(summary, "a") as f:
            f.write(report + "\n")

    if counts["CRIT"] or (args.fail_on == "warn" and counts["WARN"]):
        sys.exit(1)


if __name__ == "__main__":
    main()
