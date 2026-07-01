#!/usr/bin/env sh
set -eu

POSTGRES_BIN="${POSTGRES_BIN:-/Library/PostgreSQL/18/bin}"
PGDATA="${PGDATA:-/Library/PostgreSQL/18/data}"
PSQL="$POSTGRES_BIN/psql"
PG_CTL="$POSTGRES_BIN/pg_ctl"
HBA_FILE="$PGDATA/pg_hba.conf"
BACKUP_FILE="$PGDATA/pg_hba.conf.futurekawa.bak"
ADMIN_USER="${ADMIN_USER:-postgres}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-postgres}"

if [ ! -x "$PSQL" ] || [ ! -x "$PG_CTL" ]; then
  echo "PostgreSQL introuvable dans $POSTGRES_BIN"
  exit 1
fi

echo "Ce script va demander ton mot de passe macOS avec sudo."
echo "Il va définir le mot de passe PostgreSQL de '$ADMIN_USER' à '$ADMIN_PASSWORD'."

sudo cp "$HBA_FILE" "$BACKUP_FILE"
TMP_HBA="$(mktemp)"

{
  echo "local   all             $ADMIN_USER                              trust"
  echo "host    all             $ADMIN_USER      127.0.0.1/32            trust"
  echo "host    all             $ADMIN_USER      ::1/128                 trust"
  sudo cat "$BACKUP_FILE"
} > "$TMP_HBA"

sudo cp "$TMP_HBA" "$HBA_FILE"
rm "$TMP_HBA"

sudo -u postgres "$PG_CTL" -D "$PGDATA" reload
sleep 1

"$PSQL" -h localhost -U "$ADMIN_USER" -d postgres -c "ALTER ROLE $ADMIN_USER WITH LOGIN PASSWORD '$ADMIN_PASSWORD';"

sudo cp "$BACKUP_FILE" "$HBA_FILE"
sudo -u postgres "$PG_CTL" -D "$PGDATA" reload

echo "Mot de passe PostgreSQL réinitialisé:"
echo "  utilisateur: $ADMIN_USER"
echo "  mot de passe: $ADMIN_PASSWORD"
echo ""
echo "Tu peux maintenant relancer:"
echo "  POSTGRES_ADMIN_PASSWORD=$ADMIN_PASSWORD sh backend-siege/scripts/setup-native-postgres.sh"

