#!/usr/bin/env bash
# Loonars Security: decrypt a backup and (optionally) restore it.
#
# Usage:
#   scripts/restore.sh <file.tar.gz.gpg>                 # decrypt + verify only
#   scripts/restore.sh <file.tar.gz.gpg> <target-db-url> # restore into target
#
# Env: BACKUP_PASSPHRASE (asked interactively if not set)
#
# Restore into a NEW / empty Supabase project, never straight over the live one.
# Follows https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore
set -euo pipefail

archive="${1:?file .tar.gz.gpg}"
target="${2:-}"

if [ -z "${BACKUP_PASSPHRASE:-}" ]; then
  read -r -s -p "Passphrase backup: " BACKUP_PASSPHRASE; echo
fi

dir="$(dirname "$archive")/$(basename "$archive" .tar.gz.gpg)"
gpg --batch --quiet --pinentry-mode loopback --passphrase-fd 3 -d "$archive" 3<<<"$BACKUP_PASSPHRASE" \
  | tar -xzf - -C "$(dirname "$archive")"
echo "Didekripsi ke: $dir"

# Check the files match the manifest written at backup time.
cd "$dir"
python3 - <<'EOF'
import hashlib, json, sys
m = json.load(open("manifest.json"))
bad = [f for f, meta in m["files"].items()
       if hashlib.sha256(open(f, "rb").read()).hexdigest() != meta["sha256"]]
if bad:
    sys.exit(f"Checksum TIDAK cocok: {bad}")
print(f"Checksum cocok. Backup {m['project']} dari {m['created_at_utc']}, {m['tables_in_schema']} tabel.")
EOF

if [ -z "$target" ]; then
  echo "Tidak ada target, berhenti di sini. File SQL ada di $dir"
  exit 0
fi

read -r -p "Restore ke database target? Ketik 'restore' untuk lanjut: " ok
[ "$ok" = "restore" ] || { echo "Dibatalkan."; exit 1; }

psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file roles.sql --file schema.sql \
  --command 'SET session_replication_role = replica' \
  --file data.sql \
  --dbname "$target"
echo "Restore selesai."
