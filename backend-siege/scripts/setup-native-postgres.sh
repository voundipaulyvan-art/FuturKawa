#!/usr/bin/env sh
set -eu

POSTGRES_BIN="${POSTGRES_BIN:-/Library/PostgreSQL/18/bin}"
PSQL="$POSTGRES_BIN/psql"
DB_NAME="${DB_NAME:-futurekawa}"
DB_USER="${DB_USER:-futurekawa}"
DB_PASSWORD="${DB_PASSWORD:-futurekawa}"
INIT_SQL="${INIT_SQL:-backend-siege/db/init.sql}"
ADMIN_USER="${ADMIN_USER:-postgres}"

if [ ! -x "$PSQL" ]; then
  echo "psql introuvable dans $POSTGRES_BIN"
  echo "Définissez POSTGRES_BIN, exemple:"
  echo "POSTGRES_BIN=/opt/homebrew/opt/postgresql@16/bin sh backend-siege/scripts/setup-native-postgres.sh"
  exit 1
fi

if [ -z "${POSTGRES_ADMIN_PASSWORD:-}" ]; then
  printf "Mot de passe PostgreSQL pour l'utilisateur %s: " "$ADMIN_USER"
  stty -echo
  read POSTGRES_ADMIN_PASSWORD
  stty echo
  printf "\n"
fi

admin_psql() {
  PGPASSWORD="$POSTGRES_ADMIN_PASSWORD" "$PSQL" -h localhost -U "$ADMIN_USER" -d postgres "$@"
}

admin_psql -tc "SELECT 1 FROM pg_roles WHERE rolname = '$DB_USER'" | grep -q 1 \
  || admin_psql -c "CREATE ROLE $DB_USER WITH LOGIN PASSWORD '$DB_PASSWORD';"

admin_psql -c "ALTER ROLE $DB_USER WITH LOGIN PASSWORD '$DB_PASSWORD';"

admin_psql -tc "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'" | grep -q 1 \
  || admin_psql -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;"

PGPASSWORD="$DB_PASSWORD" "$PSQL" -h localhost -U "$DB_USER" -d "$DB_NAME" -f "$INIT_SQL"

echo "Base PostgreSQL native prête: postgres://$DB_USER:$DB_PASSWORD@localhost:5432/$DB_NAME"
