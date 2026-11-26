"""Database checks for things that can crash or block a Supabase project.

Each check runs one read-only SQL query and turns the rows into a list of
findings: (level, message). Levels: "CRIT" (act now, the system is down or
about to be), "WARN" (fix soon), "INFO" (good to know).

Thresholds come from config/projects.json ("thresholds"), with the defaults
below when a project does not set its own.
"""

DEFAULT_THRESHOLDS = {
    # Pro plan includes 8 GB of disk. Set per project in config/projects.json.
    "db_size_limit_mb": 8192,
    "db_size_warn_pct": 70,
    "db_size_crit_pct": 90,
    "connections_warn_pct": 70,
    "connections_crit_pct": 90,
    "long_query_minutes": 5,
    "idle_in_tx_minutes": 5,
    "xid_age_warn": 500_000_000,
    "xid_age_crit": 1_200_000_000,
    "sequence_warn_pct": 75,
    "sequence_crit_pct": 90,
    "cache_hit_warn_pct": 95,
    "dead_tuple_min": 50_000,
    "dead_tuple_warn_pct": 20,
    "table_size_warn_mb": 100,
    "cron_failures_warn": 1,
    "cron_failures_crit": 20,
    "http_failures_warn": 10,
    "http_failures_crit": 100,
    "cron_history_warn_rows": 100_000,
}


def _pct(a, b):
    return round(100.0 * a / b, 1) if b else 0.0


def check_db_size(rows, t):
    size_mb = rows[0]["size_mb"]
    pct = _pct(size_mb, t["db_size_limit_mb"])
    msg = f"Ukuran database {size_mb} MB dari batas {t['db_size_limit_mb']} MB ({pct}%)"
    if pct >= t["db_size_crit_pct"]:
        return [("CRIT", msg + ". Sebentar lagi database bisa jadi read-only.")]
    if pct >= t["db_size_warn_pct"]:
        return [("WARN", msg)]
    return [("OK", msg)]


def check_connections(rows, t):
    r = rows[0]
    pct = _pct(r["used"], r["max_conn"])
    msg = f"Koneksi terpakai {r['used']}/{r['max_conn']} ({pct}%)"
    if pct >= t["connections_crit_pct"]:
        return [("CRIT", msg + ". Koneksi baru akan ditolak.")]
    if pct >= t["connections_warn_pct"]:
        return [("WARN", msg)]
    return [("OK", msg)]


def check_long_queries(rows, t):
    if not rows:
        return [("OK", f"Tidak ada query aktif lebih dari {t['long_query_minutes']} menit")]
    return [
        ("WARN", f"Query berjalan {r['minutes']} menit (pid {r['pid']}, {r['usename']}): {r['query']}")
        for r in rows
    ]


def check_idle_in_tx(rows, t):
    if not rows:
        return [("OK", "Tidak ada transaksi menggantung (idle in transaction)")]
    return [
        ("WARN", f"Transaksi menggantung {r['minutes']} menit (pid {r['pid']}, {r['usename']}). "
                 "Ini menahan lock dan menghambat vacuum.")
        for r in rows
    ]


def check_blocked(rows, t):
    if not rows:
        return [("OK", "Tidak ada query yang terkunci oleh query lain")]
    return [
        ("CRIT" if r["minutes"] >= 1 else "WARN",
         f"pid {r['pid']} menunggu lock dari {r['blocked_by']} selama {r['minutes']} menit: {r['query']}")
        for r in rows
    ]


def check_xid(rows, t):
    age = rows[0]["xid_age"]
    msg = f"Umur transaction ID {age:,} (batas keras Postgres 2,1 miliar)"
    if age >= t["xid_age_crit"]:
        return [("CRIT", msg + ". Risiko wraparound: Postgres bisa berhenti menerima tulisan.")]
    if age >= t["xid_age_warn"]:
        return [("WARN", msg)]
    return [("OK", msg)]


def check_sequences(rows, t):
    out = []
    for r in rows:
        if r["pct"] >= t["sequence_crit_pct"]:
            out.append(("CRIT", f"Sequence {r['name']} sudah {r['pct']}% dari nilai maksimum. "
                                "Insert akan gagal saat habis; ubah kolom ke bigint."))
        elif r["pct"] >= t["sequence_warn_pct"]:
            out.append(("WARN", f"Sequence {r['name']} sudah {r['pct']}% dari nilai maksimum"))
    return out or [("OK", "Semua sequence masih jauh dari batas")]


def check_cache_hit(rows, t):
    pct = rows[0]["pct"]
    if pct is None:
        return [("INFO", "Cache hit ratio belum ada datanya")]
    msg = f"Cache hit ratio {pct}%"
    if pct < t["cache_hit_warn_pct"]:
        return [("WARN", msg + ". RAM kurang atau ada query yang membaca tabel penuh.")]
    return [("OK", msg)]


def check_dead_tuples(rows, t):
    out = [
        ("WARN", f"Tabel {r['tbl']}: {r['n_dead_tup']:,} baris mati ({r['pct']}%). "
                 f"Autovacuum terakhir: {r['last_autovacuum'] or 'belum pernah'}")
        for r in rows
        if r["n_dead_tup"] >= t["dead_tuple_min"] and r["pct"] >= t["dead_tuple_warn_pct"]
    ]
    return out or [("OK", "Tidak ada tabel dengan penumpukan baris mati")]


def check_big_tables(rows, t):
    out = []
    for r in rows:
        level = "WARN" if r["size_mb"] >= t["table_size_warn_mb"] else "INFO"
        out.append((level, f"{r['tbl']}: {r['size_mb']} MB, sekitar {r['est_rows']:,} baris"))
    return out


def check_no_rls(rows, t):
    if not rows:
        return [("OK", "Semua tabel di schema public sudah memakai RLS")]
    return [
        ("CRIT", f"Tabel {r['tbl']} TANPA RLS. Siapa pun yang punya anon key bisa membaca atau mengubahnya.")
        for r in rows
    ]


def check_no_pk(rows, t):
    if not rows:
        return [("OK", "Semua tabel public punya primary key")]
    return [("INFO", f"Tabel {r['tbl']} tidak punya primary key") for r in rows]


def check_invalid_indexes(rows, t):
    if not rows:
        return [("OK", "Tidak ada index rusak (invalid)")]
    return [("WARN", f"Index {r['idx']} invalid (biasanya sisa CREATE INDEX CONCURRENTLY yang gagal)")
            for r in rows]


def check_cron(rows, t):
    out = []
    for r in rows:
        level = "CRIT" if r["failures"] >= t["cron_failures_crit"] else "WARN"
        out.append((level, f"Cron job '{r['jobname']}' gagal {r['failures']}x dalam 24 jam. "
                           f"Error terakhir: {r['last_error']}"))
    return out or [("OK", "Tidak ada cron job yang gagal dalam 24 jam")]


def check_http(rows, t):
    r = rows[0]
    failed = r["failed"] or 0
    msg = (f"pg_net: {failed} dari {r['total']} panggilan HTTP gagal (timeout/5xx) dalam "
           f"riwayat yang tersimpan. Error terakhir: {r['last_error'] or '-'}")
    if failed >= t["http_failures_crit"]:
        return [("CRIT", msg)]
    if failed >= t["http_failures_warn"]:
        return [("WARN", msg)]
    return [("OK", msg)]


def check_cron_history(rows, t):
    r = rows[0]
    msg = f"Riwayat pg_cron: sekitar {r['total']:,} baris ({r['size_mb']} MB)"
    if r["total"] >= t["cron_history_warn_rows"]:
        return [("WARN", msg + ". Tabel ini terus membesar; jadwalkan pembersihan "
                             "(delete from cron.job_run_details where end_time < now() - interval '7 days').")]
    return [("OK", msg)]


def check_slots(rows, t):
    if not rows:
        return [("OK", "Tidak ada replication slot nganggur yang menahan WAL")]
    return [("WARN", f"Replication slot '{r['slot_name']}' tidak aktif dan menahan {r['retained_mb']} MB WAL. "
                     "Ini bisa memenuhi disk.") for r in rows]


CHECKS = [
    {
        "id": "db_size",
        "title": "Ukuran database",
        "sql": "select round(pg_database_size(current_database()) / 1024.0 / 1024.0, 1)::float as size_mb",
        "eval": check_db_size,
    },
    {
        "id": "connections",
        "title": "Pemakaian koneksi",
        "sql": """
            select (select count(*) from pg_stat_activity)::int as used,
                   current_setting('max_connections')::int as max_conn
        """,
        "eval": check_connections,
    },
    {
        "id": "long_queries",
        "title": "Query yang berjalan lama",
        "sql": """
            select pid, usename,
                   round(extract(epoch from now() - query_start) / 60)::int as minutes,
                   left(regexp_replace(query, '\\s+', ' ', 'g'), 160) as query
            from pg_stat_activity
            where state = 'active' and pid <> pg_backend_pid()
              and backend_type = 'client backend'
              and now() - query_start > make_interval(mins => %(long_query_minutes)s)
            order by query_start limit 10
        """,
        "eval": check_long_queries,
    },
    {
        "id": "idle_in_tx",
        "title": "Transaksi menggantung",
        "sql": """
            select pid, usename,
                   round(extract(epoch from now() - state_change) / 60)::int as minutes
            from pg_stat_activity
            where state like 'idle in transaction%%'
              and now() - state_change > make_interval(mins => %(idle_in_tx_minutes)s)
            order by state_change limit 10
        """,
        "eval": check_idle_in_tx,
    },
    {
        "id": "blocked",
        "title": "Query terkunci (lock)",
        "sql": """
            select pid, pg_blocking_pids(pid)::text as blocked_by,
                   round(extract(epoch from now() - query_start) / 60)::int as minutes,
                   left(regexp_replace(query, '\\s+', ' ', 'g'), 160) as query
            from pg_stat_activity
            where cardinality(pg_blocking_pids(pid)) > 0
            order by query_start limit 10
        """,
        "eval": check_blocked,
    },
    {
        "id": "xid",
        "title": "Transaction ID wraparound",
        "sql": "select max(age(datfrozenxid))::bigint as xid_age from pg_database",
        "eval": check_xid,
    },
    {
        "id": "sequences",
        "title": "Sequence hampir habis",
        "sql": """
            select schemaname || '.' || sequencename as name,
                   round(100.0 * last_value / max_value, 1)::float as pct
            from pg_sequences
            where last_value is not null
              and schemaname not in ('pg_catalog', 'information_schema')
              and 100.0 * last_value / max_value >= 50
            order by pct desc limit 20
        """,
        "eval": check_sequences,
    },
    {
        "id": "cache_hit",
        "title": "Cache hit ratio",
        "sql": """
            select round(100.0 * sum(heap_blks_hit) / nullif(sum(heap_blks_hit) + sum(heap_blks_read), 0), 2)::float as pct
            from pg_statio_user_tables
        """,
        "eval": check_cache_hit,
    },
    {
        "id": "dead_tuples",
        "title": "Penumpukan baris mati (bloat)",
        "sql": """
            select schemaname || '.' || relname as tbl, n_dead_tup,
                   round(100.0 * n_dead_tup / nullif(n_live_tup + n_dead_tup, 0), 1)::float as pct,
                   last_autovacuum::text
            from pg_stat_user_tables
            where n_dead_tup > 0
            order by n_dead_tup desc limit 10
        """,
        "eval": check_dead_tuples,
    },
    {
        "id": "big_tables",
        "title": "Tabel terbesar",
        "sql": """
            select n.nspname || '.' || c.relname as tbl,
                   round(pg_total_relation_size(c.oid) / 1024.0 / 1024.0, 1)::float as size_mb,
                   greatest(c.reltuples, 0)::bigint as est_rows
            from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where c.relkind in ('r', 'p')
              and n.nspname not in ('pg_catalog', 'information_schema', 'pg_toast')
            order by pg_total_relation_size(c.oid) desc limit 8
        """,
        "eval": check_big_tables,
    },
    {
        "id": "no_rls",
        "title": "Tabel tanpa RLS",
        "sql": """
            select n.nspname || '.' || c.relname as tbl
            from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where c.relkind in ('r', 'p') and n.nspname = 'public' and not c.relrowsecurity
            order by 1
        """,
        "eval": check_no_rls,
    },
    {
        "id": "no_pk",
        "title": "Tabel tanpa primary key",
        "sql": """
            select n.nspname || '.' || c.relname as tbl
            from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where c.relkind = 'r' and n.nspname = 'public'
              and not exists (select 1 from pg_constraint p where p.conrelid = c.oid and p.contype = 'p')
            order by 1 limit 30
        """,
        "eval": check_no_pk,
    },
    {
        "id": "invalid_indexes",
        "title": "Index rusak",
        "sql": """
            select n.nspname || '.' || c.relname as idx
            from pg_index i join pg_class c on c.oid = i.indexrelid
            join pg_namespace n on n.oid = c.relnamespace
            where not i.indisvalid
        """,
        "eval": check_invalid_indexes,
    },
    {
        "id": "cron",
        "title": "Cron job gagal (24 jam)",
        "requires": "cron.job_run_details",
        "sql": """
            select coalesce(j.jobname, j.jobid::text) as jobname,
                   count(*)::int as failures,
                   left((array_agg(d.return_message order by d.start_time desc))[1], 200) as last_error
            from cron.job_run_details d join cron.job j on j.jobid = d.jobid
            where d.status = 'failed' and d.start_time > now() - interval '24 hours'
            group by 1 order by 2 desc limit 15
        """,
        "eval": check_cron,
    },
    {
        "id": "http",
        "title": "Panggilan HTTP dari database (pg_net)",
        "requires": "net._http_response",
        "sql": """
            select count(*)::int as total,
                   count(*) filter (where timed_out or error_msg is not null or status_code >= 500)::int as failed,
                   left((array_agg(coalesce(error_msg, 'HTTP ' || status_code) order by created desc)
                         filter (where timed_out or error_msg is not null or status_code >= 500))[1], 200) as last_error
            from net._http_response
        """,
        "eval": check_http,
    },
    {
        "id": "cron_history",
        "title": "Riwayat pg_cron menumpuk",
        "requires": "cron.job_run_details",
        "sql": """
            -- Estimate from the catalog only: a count(*) here scans the whole
            -- table and took 14 s on a busy production database.
            select greatest(c.reltuples, 0)::bigint as total,
                   round(pg_total_relation_size(c.oid) / 1024.0 / 1024.0, 1)::float as size_mb
            from pg_class c where c.oid = 'cron.job_run_details'::regclass
        """,
        "eval": check_cron_history,
    },
    {
        "id": "slots",
        "title": "Replication slot nganggur",
        "sql": """
            select slot_name,
                   round(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn) / 1024.0 / 1024.0, 1)::float as retained_mb
            from pg_replication_slots
            where not active and restart_lsn is not null
        """,
        "eval": check_slots,
    },
]
