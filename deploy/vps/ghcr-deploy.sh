#!/usr/bin/env bash
# Fallback pull-deploy dari GHCR langsung di VPS (mirip deploy/vps/ghcr-deploy.sh di Employr).
# Berguna bila ingin VPS menarik image sendiri via cron tanpa membuka SSH dari GitHub Actions.

set -euo pipefail

APP_DIR="${APP_DIR:-/opt/fisherytrade}"
BRANCH="${BRANCH:-main}"
COMPOSE="$APP_DIR/deploy/vps/docker-compose.yml"
IMAGE_PREFIX="${IMAGE_PREFIX:-ghcr.io/riizalhp/fisherytrade}"
LOCK="/tmp/fisherytrade-deploy.lock"
STATE="$APP_DIR/.deployed-sha"
DB_CONTAINER="${DB_CONTAINER:-fisherytrade-postgres}"
DB_USER="${DB_USER:-postgres}"
DB_NAME="${DB_NAME:-fisherytrade}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/fisherytrade}"

log() { echo "[ghcr-deploy $(date '+%F %T')] $*"; }

exec 9>"$LOCK"
if ! flock -n 9; then
  log "Deploy lain masih berjalan, keluar."
  exit 0
fi

cd "$APP_DIR"
git fetch --quiet origin "$BRANCH"
OLD="$(cat "$STATE" 2>/dev/null || git rev-parse HEAD)"
NEW="$(git rev-parse "origin/$BRANCH")"
TAG="${NEW:0:12}"

if [ "$OLD" = "$NEW" ]; then
  log "Commit ${NEW:0:7} sudah ter-deploy."
  exit 0
fi

git reset --hard --quiet "$NEW"
docker network create fisherytrade_net >/dev/null 2>&1 || true
docker network connect fisherytrade_net "$DB_CONTAINER" >/dev/null 2>&1 || true

mkdir -p "$BACKUP_DIR"
backup="$BACKUP_DIR/fisherytrade-$(date +%F-%H%M%S).dump"
docker exec "$DB_CONTAINER" pg_dump -U "$DB_USER" -d "$DB_NAME" -Fc > "$backup"
test -s "$backup"

IMAGE_PREFIX="$IMAGE_PREFIX" IMAGE_TAG="$TAG" docker compose -f "$COMPOSE" pull web admin
IMAGE_PREFIX="$IMAGE_PREFIX" IMAGE_TAG="$TAG" GIT_SHA="$NEW" docker compose -f "$COMPOSE" up -d --no-build

echo "$NEW" > "$STATE"
docker image prune -f >/dev/null || true
log "Selesai deploy ${TAG}."
