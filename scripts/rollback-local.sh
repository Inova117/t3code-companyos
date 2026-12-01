#!/usr/bin/env bash
set -euo pipefail

# Restore the original T3 Code installation backed up by install-local.sh.
# Usage:
#   ./scripts/rollback-local.sh         # restore original backup (squashfs-root.bak-original)
#   ./scripts/rollback-local.sh --prev  # restore previous build (squashfs-root.bak-prev)

TARGET_BASE="${T3_INSTALL_DIR:-$HOME/Applications/T3-Code}"
TARGET_DIR="$TARGET_BASE/squashfs-root"
BACKUP_DIR="$TARGET_BASE/squashfs-root.bak-original"

if [[ "${1:-}" == "--prev" ]]; then
  BACKUP_DIR="$TARGET_BASE/squashfs-root.bak-prev"
fi

if pgrep -f "$TARGET_DIR/t3code" >/dev/null 2>&1; then
  echo "Cierra T3 Code primero antes de hacer rollback." >&2
  exit 1
fi

if [[ ! -d "$BACKUP_DIR" ]]; then
  echo "No se encontró el backup en: $BACKUP_DIR" >&2
  exit 1
fi

FAILED_DIR="$TARGET_BASE/squashfs-root.rolled-back"
rm -rf "$FAILED_DIR"
if [[ -d "$TARGET_DIR" ]]; then
  mv "$TARGET_DIR" "$FAILED_DIR"
fi

mv "$BACKUP_DIR" "$TARGET_DIR"
echo "Rollback completado desde: $BACKUP_DIR"
echo "Ahora puedes abrir T3 Code normalmente."
