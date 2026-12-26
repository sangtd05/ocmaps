#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

fail() {
  echo "error: $*" >&2
  exit 1
}

VERSION="$(node -p "require('./package.json').version")"
ZIP_NAME="ocmaps-${VERSION}.zip"
RELEASE_DIR="$ROOT_DIR/release"
STAGING="$RELEASE_DIR/.staging"

[ -f "$ROOT_DIR/dist/manifest.json" ] || fail "dist/manifest.json is missing; run pnpm build first"

rm -rf "$RELEASE_DIR"
mkdir -p "$STAGING/maps"

cp -a "$ROOT_DIR/dist/manifest.json" "$STAGING/maps/"
if [ -d "$ROOT_DIR/dist/assets" ]; then
  cp -a "$ROOT_DIR/dist/assets" "$STAGING/maps/"
fi
if [ -d "$ROOT_DIR/dist/js" ]; then
  cp -a "$ROOT_DIR/dist/js" "$STAGING/maps/"
fi

ENTRYPOINT="$(node -e "process.stdout.write(JSON.parse(require('fs').readFileSync('dist/manifest.json','utf8')).entrypoint || '')")"
[ -n "$ENTRYPOINT" ] || fail "dist/manifest.json has no entrypoint"
case "$ENTRYPOINT" in
  /*|../*|*/../*|*/..) fail "unsafe manifest entrypoint: $ENTRYPOINT" ;;
esac
[ -f "$ROOT_DIR/dist/$ENTRYPOINT" ] || fail "manifest entrypoint dist/$ENTRYPOINT is missing"
mkdir -p "$STAGING/maps/$(dirname "$ENTRYPOINT")"
cp -a "$ROOT_DIR/dist/$ENTRYPOINT" "$STAGING/maps/$ENTRYPOINT"
[ -f "$STAGING/maps/$ENTRYPOINT" ] || fail "manifest entrypoint $ENTRYPOINT is missing from staging bundle"

for extra in LICENSE README.md; do
  if [ -f "$ROOT_DIR/$extra" ]; then
    cp -a "$ROOT_DIR/$extra" "$STAGING/maps/"
  fi
done

(cd "$STAGING" && zip -q -X -r "$RELEASE_DIR/$ZIP_NAME" maps)
rm -rf "$STAGING"

(
  cd "$RELEASE_DIR"
  sha256sum "$ZIP_NAME" > sha256sum.txt
  md5sum "$ZIP_NAME" > md5sum.txt
)

echo "packaged $RELEASE_DIR/$ZIP_NAME"
