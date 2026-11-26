#!/usr/bin/env bash
# Loonars Security: backup one Supabase database.
#
# Follows Supabase's documented backup procedure (supabase db dump:
# roles, schema, data), checks that the dump is complete, then packs
# and encrypts it with AES-256 so the file is useless without the passphrase.
#
# Usage:   scripts/backup.sh <project-key> <output-dir>
# Env:     SUPABASE_DB_URL     Postgres connection string (session pooler, port 5432)
#          BACKUP_PASSPHRASE   Passphrase used to encrypt the archive
# Needs:   supabase CLI (+ Docker), gpg, gzip
set -euo pipefail

key="${1:?project key}"
out_dir="${2:?output dir}"
: "${SUPABASE_DB_URL:?SUPABASE_DB_URL belum diisi}"
: "${BACKUP_PASSPHRASE:?BACKUP_PASSPHRASE belum diisi}"

stamp="$(date -u +%Y%m%d-%H%M%S)"
name="${key}-${stamp}"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$out_dir" "$work/$name"
cd "$work/$name"

echo "::group::Dump roles, schema, data ($key)"
supabase db dump --db-url "$SUPABASE_DB_URL" -f roles.sql --role-only
supabase db dump --db-url "$SUPABASE_DB_URL" -f schema.sql
supabase db dump --db-url "$SUPABASE_DB_URL" -f data.sql --use-copy --data-only
echo "::endgroup::"

# ----- verify: a dump that silently came out empty is worse than no backup
fail() { echo "::error::Backup $key tidak valid: $*"; exit 1; }
for f in roles.sql schema.sql data.sql; do
  [ -s "$f" ] || fail "$f kosong"
done
tables=$(grep -c '^CREATE TABLE' schema.sql || true)
copies=$(grep -c '^COPY ' data.sql || true)
[ "$tables" -gt 0 ] || fail "schema.sql tidak berisi CREATE TABLE"
[ "$copies" -gt 0 ] || fail "data.sql tidak berisi data (COPY)"
tail -n 5 data.sql | grep -q 'PostgreSQL database dump complete' || fail "data.sql terpotong (tidak ada penanda selesai)"

cat > manifest.json <<EOF
{
  "project": "$key",
  "created_at_utc": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "tables_in_schema": $tables,
  "copy_blocks_in_data": $copies,
  "files": {
    "roles.sql":  {"bytes": $(stat -c %s roles.sql),  "sha256": "$(sha256sum roles.sql  | cut -d' ' -f1)"},
    "schema.sql": {"bytes": $(stat -c %s schema.sql), "sha256": "$(sha256sum schema.sql | cut -d' ' -f1)"},
    "data.sql":   {"bytes": $(stat -c %s data.sql),   "sha256": "$(sha256sum data.sql   | cut -d' ' -f1)"}
  }
}
EOF
cat manifest.json

# ----- pack + encrypt
cd "$work"
tar -czf "$name.tar.gz" "$name"
gpg --batch --yes --pinentry-mode loopback --passphrase-fd 3 \
    --symmetric --cipher-algo AES256 \
    -o "$out_dir/$name.tar.gz.gpg" "$name.tar.gz" 3<<<"$BACKUP_PASSPHRASE"

# Decrypt once to prove the archive can be opened again.
gpg --batch --quiet --pinentry-mode loopback --passphrase-fd 3 \
    -d "$out_dir/$name.tar.gz.gpg" 3<<<"$BACKUP_PASSPHRASE" | tar -tzf - >/dev/null \
  || fail "arsip terenkripsi tidak bisa dibuka kembali"

cp "$name/manifest.json" "$out_dir/$name.manifest.json"
size=$(du -h "$out_dir/$name.tar.gz.gpg" | cut -f1)
echo "Backup selesai: $out_dir/$name.tar.gz.gpg ($size, $tables tabel)"
if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
  echo "- 🟢 **$key**: \`$name.tar.gz.gpg\` ($size, $tables tabel, $copies blok data)" >> "$GITHUB_STEP_SUMMARY"
fi
if [ -n "${GITHUB_OUTPUT:-}" ]; then
  echo "name=$name" >> "$GITHUB_OUTPUT"
fi
